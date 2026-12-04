import type { PipelineStage, Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Application } from "@/models/Application";
import { startOfTodayUTC } from "@/lib/dates";
import type { AnalyticsDTO, AnalyticsRange, StageTime } from "@/lib/analytics-types";

// Aggregation expressions are deeply dynamic; strict typing here only adds noise.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Expr = any;

type TimelineEntry = { type: string; from?: string; to?: string; at?: Date };
type FacetResult = {
  byStatus: { _id: string; count: number }[];
  funnel: { applied: number; oa: number; interview: number; offer: number; responded: number }[];
  weekly: { _id: Date; count: number }[];
  sources: { _id: string; label: string; count: number; interviews: number }[];
  timelines: { _id: Types.ObjectId; timeline?: TimelineEntry[] }[];
};

const DAY = 86_400_000;

const STAGES = [
  { key: "wishlist", label: "Wishlist" },
  { key: "applied", label: "Applied" },
  { key: "oa", label: "Online assessment" },
  { key: "interview", label: "Interview" },
  { key: "offer", label: "Offer" },
  { key: "rejected", label: "Rejected" },
] as const;

const RANGE_DAYS: Record<Exclude<AnalyticsRange, "all">, number> = { "30d": 30, "90d": 90, "6m": 182 };
const RANGE_WEEKS: Record<AnalyticsRange, number> = { "30d": 5, "90d": 13, "6m": 26, all: 26 };

const weekFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

export function parseRange(value: string | string[] | undefined): AnalyticsRange {
  return value === "30d" || value === "90d" || value === "6m" ? value : "all";
}

const shiftDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
const mondayOf = (d: Date) => shiftDays(d, -((d.getUTCDay() + 6) % 7));

// How far along the pipeline a status is. Rejected counts as "applied":
// a rejection means you applied, and how far it got comes from the timeline.
const rankOf = (field: Expr): Expr => ({
  $switch: {
    branches: [
      { case: { $eq: [field, "applied"] }, then: 1 },
      { case: { $eq: [field, "rejected"] }, then: 1 },
      { case: { $eq: [field, "oa"] }, then: 2 },
      { case: { $eq: [field, "interview"] }, then: 3 },
      { case: { $eq: [field, "offer"] }, then: 4 },
    ],
    default: 0,
  },
});

const countIf = (cond: Expr): Expr => ({ $sum: { $cond: [cond, 1, 0] } });
const TL: Expr = { $ifNull: ["$timeline", []] };

export async function getAnalytics(userId: string, range: AnalyticsRange): Promise<AnalyticsDTO> {
  await connectDB();

  const today = startOfTodayUTC();
  const from = range === "all" ? null : shiftDays(today, -RANGE_DAYS[range]);
  const thisWeek = mondayOf(today);
  const weeklyFrom = shiftDays(thisWeek, -(RANGE_WEEKS[range] - 1) * 7);

  const rangeMatch: PipelineStage[] = from ? [{ $match: { refDate: { $gte: from } } }] : [];

  const pipeline: PipelineStage[] = [
    { $match: { userId } },
    {
      $addFields: {
        // Furthest stage ever reached: current status or anything in the timeline
        rank: { $max: [rankOf("$status"), { $max: { $map: { input: TL, as: "t", in: rankOf("$$t.to") } } }] },
        everRejected: {
          $or: [{ $eq: ["$status", "rejected"] }, { $in: ["rejected", { $map: { input: TL, as: "t", in: "$$t.to" } }] }],
        },
        // Date used for ranges and weekly buckets: appliedAt, else first move to Applied, else creation
        refDate: {
          $ifNull: [
            "$appliedAt",
            {
              $min: {
                $map: {
                  input: { $filter: { input: TL, as: "t", cond: { $eq: ["$$t.to", "applied"] } } },
                  as: "t",
                  in: "$$t.at",
                },
              },
            },
            { $toDate: "$_id" },
          ],
        },
      },
    },
    ...rangeMatch,
    {
      $facet: {
        byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        funnel: [
          { $match: { rank: { $gte: 1 } } },
          {
            $group: {
              _id: null,
              applied: { $sum: 1 },
              oa: countIf({ $gte: ["$rank", 2] }),
              interview: countIf({ $gte: ["$rank", 3] }),
              offer: countIf({ $gte: ["$rank", 4] }),
              responded: countIf({ $or: [{ $gte: ["$rank", 2] }, "$everRejected"] }),
            },
          },
        ],
        weekly: [
          { $match: { rank: { $gte: 1 }, refDate: { $gte: weeklyFrom } } },
          {
            $group: {
              _id: { $dateTrunc: { date: "$refDate", unit: "week", startOfWeek: "monday", timezone: "UTC" } },
              count: { $sum: 1 },
            },
          },
        ],
        sources: [
          { $match: { rank: { $gte: 1 } } },
          { $addFields: { src: { $trim: { input: { $ifNull: ["$source", ""] } } } } },
          {
            $group: {
              _id: { $toLower: "$src" }, // "LinkedIn" and "linkedin" become one row
              label: { $first: "$src" },
              count: { $sum: 1 },
              interviews: countIf({ $gte: ["$rank", 3] }),
            },
          },
          { $sort: { count: -1, _id: 1 } },
        ],
        timelines: [{ $project: { timeline: 1 } }],
      },
    },
  ];

  const [res] = await Application.aggregate<FacetResult>(pipeline);

  // Status breakdown (always all six, in board order)
  const statusCounts = new Map(res.byStatus.map((s) => [s._id, s.count]));
  const byStatus = STAGES.map((s) => ({ key: s.key, label: s.label, count: statusCounts.get(s.key) ?? 0 }));
  const all = byStatus.reduce((n, s) => n + s.count, 0);

  // Funnel and rates (relative to applications that were actually sent)
  const f = res.funnel[0] ?? { applied: 0, oa: 0, interview: 0, offer: 0, responded: 0 };
  const rate = (n: number) => (f.applied ? n / f.applied : null);
  const funnel = [
    { key: "applied", label: "Applied", count: f.applied },
    { key: "oa", label: "OA or later", count: f.oa },
    { key: "interview", label: "Interview or later", count: f.interview },
    { key: "offer", label: "Offer", count: f.offer },
  ].map((s) => ({ ...s, pct: rate(s.count) }));

  // Weekly series with empty weeks filled in
  const weekCounts = new Map(res.weekly.map((w) => [new Date(w._id).toISOString(), w.count]));
  const weekly = [];
  for (let d = weeklyFrom; d <= thisWeek; d = shiftDays(d, 7)) {
    const key = d.toISOString();
    weekly.push({ week: key, label: weekFmt.format(d), count: weekCounts.get(key) ?? 0 });
  }

  const sources = res.sources.map((s) => ({ label: s.label || "Not set", count: s.count, interviews: s.interviews }));

  return {
    range,
    totals: { all, applied: f.applied },
    rates: { response: rate(f.responded), interview: rate(f.interview), offer: rate(f.offer) },
    funnel,
    byStatus,
    weekly,
    sources,
    stages: stageDurations(res.timelines),
  };
}

// Average days spent in a column before moving on, from the timeline.
// Only finished stays are counted (time in the current column is still running).
function stageDurations(docs: FacetResult["timelines"]): StageTime[] {
  const acc = new Map<string, { total: number; n: number }>();

  for (const doc of docs) {
    const events = (doc.timeline ?? [])
      .filter((e) => e.at)
      .map((e) => ({ ...e, at: new Date(e.at!) }))
      .sort((a, b) => a.at.getTime() - b.at.getTime());

    let since = events.find((e) => e.type === "created")?.at ?? doc._id.getTimestamp();

    for (const e of events) {
      if (e.type !== "status_change" || !e.from || e.from === e.to) continue;
      const days = (e.at.getTime() - since.getTime()) / DAY;
      if (days >= 0) {
        const a = acc.get(e.from) ?? { total: 0, n: 0 };
        a.total += days;
        a.n += 1;
        acc.set(e.from, a);
      }
      since = e.at;
    }
  }

  return STAGES.filter((s) => s.key !== "offer" && s.key !== "rejected" && acc.has(s.key)).map((s) => {
    const a = acc.get(s.key)!;
    return { key: s.key, label: s.label, avgDays: Math.round((a.total / a.n) * 10) / 10, samples: a.n };
  });
}