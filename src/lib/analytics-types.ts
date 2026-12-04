export type AnalyticsRange = "30d" | "90d" | "6m" | "all";

export type FunnelStep = { key: string; label: string; count: number; pct: number | null };
export type StatusCount = { key: string; label: string; count: number };
export type WeeklyPoint = { week: string; label: string; count: number };
export type SourceRow = { label: string; count: number; interviews: number };
export type StageTime = { key: string; label: string; avgDays: number; samples: number };

export type AnalyticsDTO = {
  range: AnalyticsRange;
  totals: { all: number; applied: number };
  rates: { response: number | null; interview: number | null; offer: number | null };
  funnel: FunnelStep[];
  byStatus: StatusCount[];
  weekly: WeeklyPoint[];
  sources: SourceRow[];
  stages: StageTime[];
};