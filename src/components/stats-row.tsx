import { Layers, Hourglass, MessagesSquare, Trophy } from "lucide-react";
import type { ApplicationCard } from "@/lib/types";

export function StatsRow({ cards }: { cards: ApplicationCard[] }) {
  const count = (...s: ApplicationCard["status"][]) => cards.filter((c) => s.includes(c.status)).length;

  const stats = [
    { label: "Total applications", value: cards.length, icon: Layers },
    { label: "In progress", value: count("applied", "oa", "interview"), icon: Hourglass },
    { label: "Interviews", value: count("interview"), icon: MessagesSquare },
    { label: "Offers", value: count("offer"), icon: Trophy },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map(({ label, value, icon: Icon }) => (
        <div key={label} className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            {label}
            <Icon className="size-4" />
          </div>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
        </div>
      ))}
    </div>
  );
}