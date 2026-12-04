"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { REMINDER_TYPES, REMINDER_LABELS, type ReminderType } from "@/lib/constants";
import { daysBetween, dueLabel, localInputDate, todayUTCFromLocal } from "@/lib/dates";
import type { ReminderDoc } from "@/lib/types";

const DEFAULT_TITLES: Record<ReminderType, string> = { follow_up: "Follow up", interview: "Interview", custom: "" };
const QUICK = [
  { label: "3 days", days: 3 },
  { label: "1 week", days: 7 },
  { label: "2 weeks", days: 14 },
];
const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";
const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

export function ReminderSection({ applicationId, onChanged }: { applicationId: string; onChanged: () => void }) {
  const [items, setItems] = useState<ReminderDoc[] | null>(null);
  const [type, setType] = useState<ReminderType>("follow_up");
  const [title, setTitle] = useState(DEFAULT_TITLES.follow_up);
  const [date, setDate] = useState(() => localInputDate(7));
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/reminders?applicationId=${applicationId}`);
    if (res.ok) setItems(await res.json());
  }, [applicationId]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ applicationId, type, title, dueAt: date }),
    });
    setSaving(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      toast.error(body.issues?.[0]?.message ?? "Couldn't add the reminder");
      return;
    }
    toast.success("Reminder added");
    setTitle(DEFAULT_TITLES[type]);
    await load();
    onChanged();
  }

  async function toggle(r: ReminderDoc) {
    setItems((list) => list?.map((x) => (x._id === r._id ? { ...x, done: !x.done } : x)) ?? null);
    const res = await fetch(`/api/reminders/${r._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: !r.done }),
    });
    if (!res.ok) toast.error("Couldn't update the reminder");
    await load();
    onChanged();
  }

  async function remove(id: string) {
    const res = await fetch(`/api/reminders/${id}`, { method: "DELETE" });
    if (!res.ok) return toast.error("Couldn't delete the reminder");
    await load();
    onChanged();
  }

  const today = todayUTCFromLocal();

  return (
    <section className="grid gap-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Reminders</h3>

      {items === null ? (
        <div className="h-12 animate-pulse rounded-lg bg-muted" />
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No reminders yet.</p>
      ) : (
        <ul className="grid gap-2">
          {items.map((r) => {
            const label = dueLabel(daysBetween(today, new Date(r.dueAt)));
            return (
              <li key={r._id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                <input
                  type="checkbox"
                  checked={r.done}
                  onChange={() => toggle(r)}
                  aria-label="Mark as done"
                  className="size-4 accent-primary"
                />
                <div className="min-w-0 flex-1">
                  <p className={cn("truncate text-sm", r.done && "text-muted-foreground line-through")}>{r.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {REMINDER_LABELS[r.type]} · {dateFmt.format(new Date(r.dueAt))}
                  </p>
                </div>
                {!r.done && (
                  <span className={cn("shrink-0 rounded-md px-1.5 py-0.5 text-xs font-medium", label.tone)}>{label.text}</span>
                )}
                <button onClick={() => remove(r._id)} aria-label="Delete reminder" className="text-muted-foreground hover:text-foreground">
                  <X className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={add} className="grid gap-2 rounded-lg bg-muted/50 p-3">
        <div className="grid gap-2 sm:grid-cols-[130px_1fr]">
          <select
            aria-label="Reminder type"
            value={type}
            onChange={(e) => {
              const t = e.target.value as ReminderType;
              setType(t);
              setTitle(DEFAULT_TITLES[t]);
            }}
            className={selectClass}
          >
            {REMINDER_TYPES.map((t) => <option key={t} value={t}>{REMINDER_LABELS[t]}</option>)}
          </select>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What do you need to do?" required className="bg-background" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required className="w-auto bg-background" />
          {QUICK.map((q) => (
            <Button key={q.days} type="button" size="sm" variant="outline" onClick={() => setDate(localInputDate(q.days))}>
              {q.label}
            </Button>
          ))}
          <Button type="submit" size="sm" disabled={saving} className="ml-auto">
            <Plus className="size-4" /> Add
          </Button>
        </div>
      </form>
    </section>
  );
}