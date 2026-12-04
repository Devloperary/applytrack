const DAY = 86_400_000;

/** Today at 00:00 UTC (server side) */
export function startOfTodayUTC() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

/** The user's local calendar date, as 00:00 UTC (browser side) */
export function todayUTCFromLocal() {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
}

export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
export const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / DAY);

/** "YYYY-MM-DD" for a date input, n days from today in local time */
export function localInputDate(daysFromNow: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function dueLabel(daysLeft: number) {
  if (daysLeft < 0) return { text: `Overdue by ${-daysLeft}d`, tone: "bg-rose-100 text-rose-700" };
  if (daysLeft === 0) return { text: "Due today", tone: "bg-rose-100 text-rose-700" };
  if (daysLeft === 1) return { text: "Tomorrow", tone: "bg-amber-100 text-amber-700" };
  if (daysLeft <= 7) return { text: `In ${daysLeft} days`, tone: "bg-amber-100 text-amber-700" };
  return { text: `In ${daysLeft} days`, tone: "bg-muted text-muted-foreground" };
}