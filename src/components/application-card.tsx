"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ExternalLink, MapPin, CalendarClock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ApplicationCard } from "@/lib/types";

export function SortableCard({ card, onOpen }: { card: ApplicationCard; onOpen: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("cursor-grab active:cursor-grabbing", isDragging && "opacity-40")}
      onClick={() => onOpen(card.id)}
      {...attributes}
      {...listeners}
    >
      <CardView card={card} />
    </div>
  );
}

export function CardView({ card, overlay = false }: { card: ApplicationCard; overlay?: boolean }) {
  return (
    <article
      className={cn(
        "group rounded-lg border bg-card p-3 shadow-sm transition hover:shadow-md",
        overlay && "rotate-2 shadow-xl ring-2 ring-primary/20"
      )}
    >
      <div className="flex items-start gap-3">
        <CompanyAvatar name={card.company} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{card.company}</p>
          <p className="truncate text-xs text-muted-foreground">{card.role}</p>
        </div>
        {card.jobUrl && (
          <a
            href={card.jobUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open job posting"
            onClick={(e) => e.stopPropagation()}
            className="text-muted-foreground transition hover:text-foreground md:opacity-0 md:group-hover:opacity-100"
          >
            <ExternalLink className="size-4" />
          </a>
        )}
      </div>

      {(card.location || card.deadline) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {card.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" />
              {card.location}
            </span>
          )}
          {card.deadline && card.daysLeft !== null && <DeadlineBadge iso={card.deadline} daysLeft={card.daysLeft} />}
        </div>
      )}
    </article>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

function DeadlineBadge({ iso, daysLeft }: { iso: string; daysLeft: number }) {
  let text = `Due ${dateFmt.format(new Date(iso))}`;
  let tone = "bg-muted text-muted-foreground";

  if (daysLeft < 0) text = "Deadline passed";
  else if (daysLeft === 0) { text = "Due today"; tone = "bg-rose-100 text-rose-700"; }
  else if (daysLeft <= 3) { text = `Due in ${daysLeft}d`; tone = "bg-rose-100 text-rose-700"; }
  else if (daysLeft <= 7) { text = `Due in ${daysLeft}d`; tone = "bg-amber-100 text-amber-700"; }

  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium", tone)}>
      <CalendarClock className="size-3" />
      {text}
    </span>
  );
}

const AVATAR_COLORS = [
  "bg-blue-100 text-blue-700",
  "bg-violet-100 text-violet-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-cyan-100 text-cyan-700",
];

export function CompanyAvatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md font-semibold",
        size === "lg" ? "size-11 text-base" : "size-9 text-sm",
        AVATAR_COLORS[hash % AVATAR_COLORS.length]
      )}
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}