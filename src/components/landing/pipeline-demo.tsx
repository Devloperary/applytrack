"use client";

import { useEffect, useState } from "react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { CalendarClock, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  STATUSES,
  STATUS_DOT,
  STATUS_EMPTY_TEXT,
  STATUS_LABELS,
  type Status,
} from "@/lib/constants";

type DemoCard = {
  id: string;
  company: string;
  role: string;
  location: string;
  note?: string;
};

const CARDS: Record<Status, DemoCard[]> = {
  wishlist: [
    { id: "saltmarsh", company: "Saltmarsh Games", role: "Game design intern", location: "Remote" },
  ],
  applied: [
    {
      id: "northwind",
      company: "Northwind Analytics",
      role: "Data analyst intern",
      location: "Pune",
      note: "Follow up in 5 days",
    },
    {
      id: "juniper",
      company: "Juniper Freight",
      role: "Backend intern",
      location: "Bengaluru",
      note: "Follow up in 7 days",
    },
  ],
  oa: [],
  interview: [
    { id: "halden", company: "Halden Labs", role: "Frontend intern", location: "Bengaluru" },
  ],
  offer: [
    { id: "pellucid", company: "Pellucid Health", role: "Product design intern", location: "Hyderabad" },
  ],
  rejected: [
    { id: "orbitry", company: "Orbitry", role: "ML research intern", location: "Remote" },
  ],
};

const MOVING: DemoCard = {
  id: "corvid",
  company: "Corvid Data",
  role: "Software engineer intern",
  location: "Hyderabad",
};

/** Narrow screens show only the columns the moving card passes through. */
const COLUMN_VISIBILITY: Record<Status, string> = {
  wishlist: "hidden lg:flex",
  applied: "hidden sm:flex",
  oa: "flex",
  interview: "flex",
  offer: "hidden lg:flex",
  rejected: "hidden lg:flex",
};

const MOVE_DELAY_MS = 1400;

export function PipelineDemo() {
  const reduceMotion = useReducedMotion();
  const [moved, setMoved] = useState(false);
  const showMoved = moved || reduceMotion === true;

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setTimeout(() => setMoved(true), MOVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  return (
    <figure>
      <div aria-hidden="true" className="rounded-xl border bg-card p-2 sm:p-3">
        <LayoutGroup>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {STATUSES.map((status) => {
              const cards = [...CARDS[status]];
              if (status === "oa" && !showMoved) cards.unshift(MOVING);
              if (status === "interview" && showMoved) cards.unshift(MOVING);

              return (
                <section
                  key={status}
                  className={cn(
                    "min-w-0 flex-col gap-2 rounded-lg bg-muted/60 p-2",
                    COLUMN_VISIBILITY[status],
                  )}
                >
                  <header className="flex items-center gap-2 px-1 py-1">
                    <span className={cn("size-2 shrink-0 rounded-full", STATUS_DOT[status])} />
                    <span className="truncate text-xs font-medium">{STATUS_LABELS[status]}</span>
                    <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                      {cards.length}
                    </span>
                  </header>

                  {cards.length === 0 ? (
                    <div className="grid min-h-20 place-items-center rounded-lg border border-dashed px-2 text-center text-xs text-muted-foreground">
                      {STATUS_EMPTY_TEXT[status]}
                    </div>
                  ) : (
                    cards.map((card) => (
                      <DemoCardView
                        key={card.id}
                        card={card}
                        highlighted={showMoved && card.id === MOVING.id}
                      />
                    ))
                  )}
                </section>
              );
            })}
          </div>
        </LayoutGroup>
      </div>

      <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-sm text-muted-foreground">
        <span className="min-h-5">
          {showMoved && (
            <motion.span
              className="block"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: reduceMotion ? 0 : 0.6, duration: 0.25, ease: "easeOut" }}
            >
              Corvid Data moved to Interview. The move is saved to its timeline.
            </motion.span>
          )}
        </span>
        <span>Example board with made-up companies.</span>
      </figcaption>
    </figure>
  );
}

function DemoCardView({ card, highlighted }: { card: DemoCard; highlighted: boolean }) {
  return (
    <motion.article
      layoutId={card.id}
      layout
      transition={{ type: "spring", duration: 0.7, bounce: 0.15 }}
      className={cn(
        "rounded-lg border bg-card p-2.5 shadow-sm",
        highlighted && "ring-2 ring-primary/30",
      )}
    >
      <div className="flex items-start gap-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-secondary text-xs font-semibold text-secondary-foreground">
          {card.company[0]}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium leading-tight">{card.company}</p>
          <p className="truncate text-xs text-muted-foreground">{card.role}</p>
        </div>
      </div>
      <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
        <MapPin className="size-3 shrink-0" />
        {card.location}
      </p>
      {card.note && (
        <p className="mt-1.5 inline-flex max-w-full items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground">
          <CalendarClock className="size-3 shrink-0" />
          <span className="truncate">{card.note}</span>
        </p>
      )}
    </motion.article>
  );
}
