import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { AppHeader } from "@/components/app-header";
import { BarList } from "@/components/analytics/bar-list";
import { RangeTabs } from "@/components/analytics/range-tabs";
import { WeeklyChart } from "@/components/analytics/weekly-chart";
import { getAnalytics, parseRange } from "@/lib/analytics";
import { STATUS_COLOR } from "@/lib/constants";

export const metadata = { title: "Analytics · ApplyTrack" };

const LABEL_COLOR: Record<string, string> = {
  Wishlist: STATUS_COLOR.wishlist,
  Applied: STATUS_COLOR.applied,
  "Online assessment": STATUS_COLOR.oa,
  Assessment: STATUS_COLOR.oa,
  Interview: STATUS_COLOR.interview,
  Offer: STATUS_COLOR.offer,
  Rejected: STATUS_COLOR.rejected,
};

type SearchParams = Promise<{ range?: string | string[] }>;

export default function AnalyticsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        <Suspense fallback={<AnalyticsSkeleton />}>
          <AnalyticsContent searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function AnalyticsContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const range = parseRange((await searchParams).range);
  const data = await getAnalytics(userId, range);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground">How your applications are progressing.</p>
        </div>
        <RangeTabs current={range} />
      </div>

      {data.totals.all === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">No applications in this period</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add a few on the{" "}
            <Link href="/" className="underline underline-offset-4">
              board
            </Link>{" "}
            or pick a wider date range.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Applications sent" value={String(data.totals.applied)} hint={`${data.totals.all} tracked in total`} />
            <Metric label="Response rate" value={pct(data.rates.response)} hint="Any reply, including rejections" />
            <Metric label="Interview rate" value={pct(data.rates.interview)} hint="Reached interview or later" />
            <Metric label="Offer rate" value={pct(data.rates.offer)} hint="Sent applications that got an offer" />
          </div>

          <Panel title="Applications per week" description="By date applied · weeks start Monday (UTC)">
            <WeeklyChart data={data.weekly} />
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Funnel" description="Share of sent applications that reached each stage">
              <BarList
                items={data.funnel.map((s) => ({ label: s.label, value: s.count, hint: pct(s.pct), color: LABEL_COLOR[s.label] }))}
                emptyText="Move a card to Applied to start the funnel."
              />
            </Panel>

            <Panel title="Sources" description="Where you found the job · interview rate per source">
              <BarList
                items={data.sources.map((s) => ({
                  label: s.label,
                  value: s.count,
                  hint: `${pct(s.count ? s.interviews / s.count : null)} interviews`,
                }))}
                emptyText="Fill in the Source field on your applications to see this."
              />
            </Panel>

            <Panel title="Current status" description="Where every tracked application is now">
              <BarList items={data.byStatus.map((s) => ({ label: s.label, value: s.count, color: LABEL_COLOR[s.label] }))} />
            </Panel>

            <Panel title="Average time in each stage" description="Days spent in a column before moving on">
              <BarList
                items={data.stages.map((s) => ({
                  label: s.label,
                  value: s.avgDays,
                  display: `${s.avgDays} d`,
                  hint: `${s.samples} move${s.samples === 1 ? "" : "s"}`,
                }))}
                emptyText="Move a few cards between columns to see this."
              />
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}

function pct(v: number | null) {
  return v === null ? "—" : `${Math.round(v * 100)}%`;
}

function Metric({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-xl border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function Panel({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-5">
      <h2 className="font-semibold">{title}</h2>
      <p className="mb-4 text-sm text-muted-foreground">{description}</p>
      {children}
    </section>
  );
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 w-48 rounded-md bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl bg-muted" />
        ))}
      </div>
      <div className="h-80 rounded-xl bg-muted" />
    </div>
  );
}