import type { Types } from "mongoose";
import { Reminder } from "@/models/Reminder";
import { FOLLOW_UP_DAYS } from "@/lib/constants";
import { addDays, startOfTodayUTC } from "@/lib/dates";

type Id = string | Types.ObjectId;

/** Create a follow-up reminder unless one is already pending */
export async function ensureFollowUp(userId: string, applicationId: Id, company: string) {
  const exists = await Reminder.exists({ userId, applicationId, type: "follow_up", done: false });
  if (exists) return;
  await Reminder.create({
    userId,
    applicationId,
    type: "follow_up",
    title: `Follow up with ${company}`,
    dueAt: addDays(startOfTodayUTC(), FOLLOW_UP_DAYS),
  });
}

/** The company replied, so pending follow-ups are no longer needed */
export async function closeFollowUps(userId: string, applicationId: Id) {
  await Reminder.updateMany(
    { userId, applicationId, type: "follow_up", done: false },
    { $set: { done: true } }
  );
}