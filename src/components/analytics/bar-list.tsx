type BarItem = { label: string; value: number; display?: string; hint?: string };

export function BarList({ items, emptyText = "No data yet." }: { items: BarItem[]; emptyText?: string }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">{emptyText}</p>;

  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium">{i.label}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {i.display ?? i.value}
              {i.hint && <span className="ml-2 text-xs">{i.hint}</span>}
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted">
            <div className="h-2 rounded-full bg-primary" style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}