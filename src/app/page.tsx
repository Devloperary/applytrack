import { Suspense } from "react";
import { connection } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { connectDB } from "@/lib/db";
import { Application } from "@/models/Application";
import { Reminder } from "@/models/Reminder";
import { STATUSES, type Status, type ReminderType } from "@/lib/constants";
import { addDays, daysBetween, startOfTodayUTC } from "@/lib/dates";
import type { ApplicationCard, ReminderItem } from "@/lib/types";
import { AppHeader } from "@/components/app-header";
import { AddApplicationDialog } from "@/components/add-application-dialog";
import { TestDigestButton } from "@/components/test-digest-button";
import { StatsRow } from "@/components/stats-row";
import { UpcomingReminders } from "@/components/upcoming-reminders";
import { KanbanBoard } from "@/components/kanban-board";

export default function Home() {
  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-[1600px] space-y-6 px-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Applications</h1>
            <p className="text-sm text-muted-foreground">Track every opportunity from wishlist to offer.</p>
          </div>
          <div className="flex gap-2">
            <TestDigestButton />
            <AddApplicationDialog />
          </div>
        </div>

        <Suspense fallback={<DashboardSkeleton />}>
          <Dashboard />
        </Suspense>
      </main>
    </>
  );
}

async function Dashboard() {
  await connection();
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();

  await connectDB();
  const today = startOfTodayUTC();

  const [apps, reminders] = await Promise.all([
    Application.find({ userId })
      .select("company role status order deadline location jobUrl")
      .sort({ order: 1 })
      .lean(),
    Reminder.find({ userId, done: false, dueAt: { $lte: addDays(today, 7) } })
      .sort({ dueAt: 1 })
      .limit(12)
      .lean(),
  ]);

  const cards: ApplicationCard[] = apps.map((a) => ({
    id: String(a._id),
    company: a.company,
    role: a.role,
    status: a.status as Status,
    location: a.location ?? null,
    jobUrl: a.jobUrl ?? null,
    deadline: a.deadline ? a.deadline.toISOString() : null,
    daysLeft: a.deadline ? daysBetween(today, a.deadline) : null,
  }));

  const companyById = new Map(cards.map((c) => [c.id, c.company]));
  const upcoming: ReminderItem[] = reminders.map((r) => ({
    id: String(r._id),
    title: r.title,
    type: r.type as ReminderType,
    company: companyById.get(String(r.applicationId)) ?? "",
    daysLeft: daysBetween(today, r.dueAt),
  }));

  return (
    <div className="space-y-6">
      <StatsRow cards={cards} />
      <UpcomingReminders items={upcoming} />
      <KanbanBoard cards={cards} />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-[88px] animate-pulse rounded-xl border bg-card" />)}
      </div>
      <div className="flex gap-4 overflow-hidden">
        {STATUSES.map((s) => <div key={s} className="h-64 min-w-[240px] flex-1 animate-pulse rounded-xl bg-muted/60" />)}
      </div>
    </div>
  );
}