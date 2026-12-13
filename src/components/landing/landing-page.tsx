import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { PipelineDemo } from "@/components/landing/pipeline-demo";
import { BarList, type BarItem } from "@/components/analytics/bar-list";
import { STATUS_COLOR, STATUS_LABELS } from "@/lib/constants";

const CTA_CLASS =
  "inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

const FUNNEL: BarItem[] = [
  { label: STATUS_LABELS.applied, value: 24, color: STATUS_COLOR.applied },
  { label: STATUS_LABELS.oa, value: 11, hint: "46%", color: STATUS_COLOR.oa },
  { label: STATUS_LABELS.interview, value: 6, hint: "25%", color: STATUS_COLOR.interview },
  { label: STATUS_LABELS.offer, value: 2, hint: "8%", color: STATUS_COLOR.offer },
];

const ROWS = [
  {
    title: "Follow-ups set themselves",
    body: "Move a card to Applied and a follow-up is scheduled for 7 days later. Each morning, an email lists what's due.",
    demo: <ReminderFragment />,
  },
  {
    title: "Check your fit before you apply",
    body: "Paste the job description and pick a resume. You get a match score, the skills you already show, and the keywords you're missing.",
    demo: <MatchFragment />,
  },
  {
    title: "See where your search stalls",
    body: "Response, interview and offer rates, plus how long applications sit in each stage.",
    demo: (
      <div className="max-w-sm rounded-xl border bg-card p-4">
        <BarList items={FUNNEL} />
      </div>
    ),
  },
];

export default function LandingPage() {
  const year = new Date().getFullYear();

  return (
    <div className="bg-background text-foreground">
      <section className="mx-auto max-w-7xl px-6 pb-16 pt-20 md:pt-28">
        <h1 className="max-w-[16ch] text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
          Every application, from wishlist to offer.
        </h1>
        <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-muted-foreground">
          Drag each application to its next stage. ApplyTrack logs the move, reminds you to
          follow up, and keeps a record of which resume you sent.
        </p>
        <div className="mt-8">
          <Link href="/dashboard" className={CTA_CLASS}>
            Start tracking
          </Link>
        </div>
        <div className="mt-14">
          <PipelineDemo />
        </div>
      </section>

      <section className="border-t">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <h2 className="max-w-[24ch] text-3xl font-semibold tracking-tight sm:text-4xl">
            What ApplyTrack does with each application
          </h2>
          <div className="mt-12 divide-y border-y">
            {ROWS.map((row) => (
              <div key={row.title} className="grid gap-6 py-10 md:grid-cols-2 md:gap-16">
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">{row.title}</h3>
                  <p className="mt-3 max-w-[46ch] leading-relaxed text-muted-foreground">
                    {row.body}
                  </p>
                </div>
                <div>{row.demo}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-6 px-6 pb-20 md:flex-row md:items-center md:justify-between">
          <h2 className="max-w-[22ch] text-3xl font-semibold tracking-tight">
            Start with the applications you&apos;ve already sent.
          </h2>
          <Link href="/dashboard" className={CTA_CLASS}>
            Start tracking
          </Link>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} ApplyTrack</p>
          <nav aria-label="Footer">
            <ul className="flex gap-6">
              <li><Link href="/dashboard" className="hover:text-foreground">Applications</Link></li>
              <li><Link href="/analytics" className="hover:text-foreground">Analytics</Link></li>
              <li><Link href="/resumes" className="hover:text-foreground">Resumes</Link></li>
            </ul>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function Avatar({ letter }: { letter: string }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-sm font-semibold text-secondary-foreground">
      {letter}
    </span>
  );
}

function ReminderFragment() {
  return (
    <div className="max-w-sm rounded-xl border bg-card p-4">
      <div className="flex items-center gap-3">
        <Avatar letter="N" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">Northwind Analytics</p>
          <p className="truncate text-xs text-muted-foreground">Data analyst intern</p>
        </div>
      </div>
      <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
        <CalendarClock className="size-3.5" aria-hidden="true" />
        Follow up on 18 Dec
      </p>
    </div>
  );
}

function MatchFragment() {
  return (
    <div className="max-w-sm rounded-xl border bg-card p-4">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-sm font-medium">Halden Labs, frontend intern</p>
        <p className="shrink-0 text-2xl font-semibold tabular-nums text-primary">
          72<span className="text-sm font-normal text-muted-foreground">/100</span>
        </p>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">On your resume</p>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">
        {["React", "TypeScript", "REST APIs"].map((skill) => (
          <li key={skill} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">
            {skill}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">Missing from your resume</p>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">
        {["GraphQL", "Playwright"].map((skill) => (
          <li key={skill} className="rounded-full border border-dashed px-2.5 py-0.5 text-xs text-muted-foreground">
            {skill}
          </li>
        ))}
      </ul>
    </div>
  );
}
