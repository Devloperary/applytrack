export type BarItem = {
  label: string;
  value: number;
  display?: string;
  hint?: string;
  /** Any CSS color, e.g. STATUS_COLOR.applied. Falls back to the primary color. */
  color?: string;
};

export function BarList({
  items,
  emptyText = "No data yet.",
}: {
  items: BarItem[];
  emptyText?: string;
}) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }

  const max = Math.max(1, ...items.map((item) => item.value));

  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.label} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium">{item.label}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {item.display ?? item.value}
              {item.hint && <span className="ml-1.5 text-xs">{item.hint}</span>}
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted">
            <div
              className="h-2 rounded-full bg-primary"
              style={{
                width: `${(item.value / max) * 100}%`,
                ...(item.color ? { backgroundColor: item.color } : {}),
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
