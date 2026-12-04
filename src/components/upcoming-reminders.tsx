"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { dueLabel } from "@/lib/dates";
import type { ReminderItem } from "@/lib/types";

export function UpcomingReminders({ items }: { items: ReminderItem[] }) {
  const router = useRouter();
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const visible = items.filter((i) => !doneIds.includes(i.id));
  if (visible.length === 0) return null;

  async function complete(id: string) {
    setDoneIds((ids) => [...ids, id]); // hide immediately
    const res = await fetch(`/api/reminders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: true }),
    });
    if (!res.ok) {
      setDoneIds((ids) => ids.filter((x) => x !== id));
      toast.error("Couldn't update the reminder");
      return;
    }
    toast.success("Reminder done");
    router.refresh();
  }

  return (
    <section className="rounded-xl border bg-card p-4 shadow-sm">
      <header className="mb-3 flex items-center gap-2">
        <Bell className="size-4 text-muted-foreground" />
        <h2 className="text-sm font-medium">Upcoming reminders</h2>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs tabular-nums text-muted-foreground">{visible.length}</span>
        <span className="ml-auto text-xs text-muted-foreground">Next 7 days</span>
      </header>

      <div className="flex gap-3 overflow-x-auto pb-1">
        {visible.map((r) => {
          const label = dueLabel(r.daysLeft);
          return (
            <div key={r.id} className="flex w-64 shrink-0 items-start gap-3 rounded-lg border p-3">
              <button
                onClick={() => complete(r.id)}
                aria-label="Mark as done"
                className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-transparent transition hover:border-emerald-500 hover:text-emerald-500"
              >
                <Check className="size-3" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{r.title}</p>
                <p className="truncate text-xs text-muted-foreground">{r.company}</p>
                <span className={cn("mt-2 inline-block rounded-md px-1.5 py-0.5 text-xs font-medium", label.tone)}>
                  {label.text}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}