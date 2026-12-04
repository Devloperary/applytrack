import type { Types } from "mongoose";
import { clerkClient } from "@clerk/nextjs/server";
import { Resend } from "resend";
import { connectDB } from "@/lib/db";
import { Application } from "@/models/Application";
import { Reminder } from "@/models/Reminder";
import { addDays, daysBetween, startOfTodayUTC } from "@/lib/dates";

type DigestItem = { title: string; detail: string; when: string };
type UserDigest = { reminders: DigestItem[]; deadlines: DigestItem[]; reminderIds: Types.ObjectId[] };

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function sendDigests({ onlyUserId }: { onlyUserId?: string } = {}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) throw new Error("RESEND_API_KEY and EMAIL_FROM must be set");
  const resend = new Resend(apiKey);

  await connectDB();
  const today = startOfTodayUTC();
  const scope = onlyUserId ? { userId: onlyUserId } : {};

  const [reminders, deadlines] = await Promise.all([
    // Due today or overdue, and not emailed yet
    Reminder.find({ ...scope, done: false, emailedAt: null, dueAt: { $lte: today } }).sort({ dueAt: 1 }).lean(),
    // Wishlist items whose application deadline is within 3 days
    Application.find({ ...scope, status: "wishlist", deadline: { $gte: today, $lte: addDays(today, 3) } })
      .select("userId company role deadline")
      .sort({ deadline: 1 })
      .lean(),
  ]);

  // Company names for the reminders
  const appIds = [...new Set(reminders.map((r) => String(r.applicationId)))];
  const apps = await Application.find({ _id: { $in: appIds } }).select("company role").lean();
  const appMap = new Map(apps.map((a) => [String(a._id), a]));

  // Group everything by user
  const byUser = new Map<string, UserDigest>();
  const bucket = (id: string) => {
    let b = byUser.get(id);
    if (!b) byUser.set(id, (b = { reminders: [], deadlines: [], reminderIds: [] }));
    return b;
  };

  for (const r of reminders) {
    const app = appMap.get(String(r.applicationId));
    const overdue = daysBetween(r.dueAt, today);
    const b = bucket(r.userId);
    b.reminders.push({
      title: r.title,
      detail: app ? `${app.company} · ${app.role}` : "",
      when: overdue === 0 ? "Today" : `Overdue by ${overdue}d`,
    });
    b.reminderIds.push(r._id);
  }

  for (const a of deadlines) {
    const left = daysBetween(today, a.deadline!);
    bucket(a.userId).deadlines.push({
      title: `${a.company} · ${a.role}`,
      detail: `Deadline ${dateFmt.format(a.deadline!)}`,
      when: left === 0 ? "Today" : `In ${left}d`,
    });
  }

  const clerk = await clerkClient();
  let sent = 0;
  let failed = 0;

  for (const [userId, items] of byUser) {
    try {
      const user = await clerk.users.getUser(userId);
      const to = user.primaryEmailAddress?.emailAddress;
      if (!to) throw new Error("User has no email address");

      const total = items.reminders.length + items.deadlines.length;
      const { error } = await resend.emails.send({
        from,
        to,
        subject: `ApplyTrack: ${total} thing${total === 1 ? "" : "s"} need your attention today`,
        html: renderDigest(user.firstName, items),
      });
      if (error) throw new Error(error.message);

      if (items.reminderIds.length) {
        await Reminder.updateMany({ _id: { $in: items.reminderIds } }, { $set: { emailedAt: new Date() } });
      }
      sent++;
    } catch (err) {
      console.error(`Digest failed for ${userId}:`, err);
      failed++;
    }
    await sleep(600); // stay under Resend's rate limit
  }

  return { users: byUser.size, sent, failed };
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function renderDigest(firstName: string | null, items: UserDigest) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const section = (title: string, list: DigestItem[]) =>
    list.length === 0
      ? ""
      : `<h2 style="font-size:12px;margin:24px 0 8px;color:#6b7280;text-transform:uppercase;letter-spacing:.05em">${title}</h2>
         ${list
           .map(
             (i) => `<div style="padding:12px 14px;border:1px solid #e5e7eb;border-radius:8px;margin-bottom:8px">
               <div style="font-weight:600;color:#111827;font-size:14px">${esc(i.title)}</div>
               <div style="font-size:13px;color:#6b7280;margin-top:2px">${esc(i.detail)}${i.detail ? " · " : ""}<span style="color:#b91c1c;font-weight:500">${esc(i.when)}</span></div>
             </div>`
           )
           .join("")}`;

  return `<!doctype html><html><body style="margin:0;background:#f9fafb;font-family:-apple-system,'Segoe UI',Roboto,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px">
    <div style="background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;padding:28px">
      <h1 style="margin:0;font-size:20px;color:#111827">Good morning${firstName ? `, ${esc(firstName)}` : ""}</h1>
      <p style="color:#4b5563;font-size:14px;margin:8px 0 0">Here's what needs your attention today.</p>
      ${section("Reminders", items.reminders)}
      ${section("Deadlines in the next 3 days", items.deadlines)}
      <a href="${appUrl}" style="display:inline-block;margin-top:20px;background:#111827;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:8px;font-size:14px">Open ApplyTrack</a>
    </div>
    <p style="text-align:center;color:#9ca3af;font-size:12px;margin-top:16px">Sent by ApplyTrack because you have reminders due.</p>
  </div></body></html>`;
}