import Link from "next/link";
import { cn } from "@/lib/utils";
import type { AnalyticsRange } from "@/lib/analytics-types";

const OPTIONS: { value: AnalyticsRange; label: string }[] = [
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "6m", label: "6 months" },
  { value: "all", label: "All time" },
];

export function RangeTabs({ current }: { current: AnalyticsRange }) {
  return (
    <nav className="inline-flex rounded-lg border bg-muted/40 p-1 text-sm" aria-label="Date range">
      {OPTIONS.map((o) => (
        <Link
          key={o.value}
          href={o.value === "all" ? "/analytics" : `/analytics?range=${o.value}`}
          scroll={false}
          aria-current={current === o.value ? "page" : undefined}
          className={cn(
            "rounded-md px-3 py-1.5 transition-colors",
            current === o.value ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}