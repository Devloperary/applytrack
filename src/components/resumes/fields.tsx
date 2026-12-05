"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { removeAt, replaceAt } from "@/lib/resume-defaults";
import { RESUME_LIMITS } from "@/lib/resume-constants";

export const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <Label>{label}</Label>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{children}</h3>
  );
}

export function IconButton({
  label,
  onClick,
  disabled,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn("size-8", className)}
    >
      {children}
    </Button>
  );
}

/** <input type="month"> gives "YYYY-MM" directly. Browsers without it show a text box. */
export function MonthInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  return (
    <Input
      type="month"
      placeholder="YYYY-MM"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

/** One card per list item: title, move up/down, two-step remove. */
export function ItemShell({
  title,
  index,
  count,
  onMove,
  onRemove,
  children,
}: {
  title: string;
  index: number;
  count: number;
  onMove: (to: number) => void;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (!confirm) return;
    const timer = setTimeout(() => setConfirm(false), 4000);
    return () => clearTimeout(timer);
  }, [confirm]);

  return (
    <div className="grid gap-4 rounded-lg border p-4">
      <div className="flex items-center gap-1">
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{title || "New entry"}</p>
        <IconButton label="Move up" disabled={index === 0} onClick={() => onMove(index - 1)}>
          <ArrowUp />
        </IconButton>
        <IconButton label="Move down" disabled={index === count - 1} onClick={() => onMove(index + 1)}>
          <ArrowDown />
        </IconButton>
        {confirm ? (
          <Button type="button" variant="destructive" size="sm" onClick={onRemove}>
            Remove?
          </Button>
        ) : (
          <IconButton label="Remove" onClick={() => setConfirm(true)}>
            <Trash2 />
          </IconButton>
        )}
      </div>
      {children}
    </div>
  );
}

/** Bullet points. Enter adds a bullet below; Backspace on an empty bullet removes it. */
export function BulletList({
  value,
  onChange,
  placeholder,
  addLabel = "Add bullet",
  max = RESUME_LIMITS.bullets,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  addLabel?: string;
  max?: number;
}) {
  const refs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const pendingFocus = useRef<number | null>(null);

  // After a bullet is added/removed, focus the right box once it has rendered.
  useEffect(() => {
    if (pendingFocus.current === null) return;
    refs.current[pendingFocus.current]?.focus();
    pendingFocus.current = null;
  });

  function add(at: number) {
    if (value.length >= max) return;
    const next = [...value];
    next.splice(at, 0, "");
    pendingFocus.current = at;
    onChange(next);
  }

  function remove(i: number) {
    pendingFocus.current = Math.max(0, i - 1);
    onChange(removeAt(value, i));
  }

  return (
    <div className="grid gap-2">
      {value.map((bullet, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="mt-3 size-1.5 shrink-0 rounded-full bg-muted-foreground" />
          <Textarea
            ref={(el) => {
              refs.current[i] = el;
            }}
            rows={2}
            value={bullet}
            maxLength={RESUME_LIMITS.text}
            placeholder={placeholder}
            className="min-h-0 resize-none"
            onChange={(e) => onChange(replaceAt(value, i, e.target.value.replace(/\n/g, " ")))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                add(i + 1);
              } else if (e.key === "Backspace" && bullet === "") {
                e.preventDefault();
                remove(i);
              }
            }}
          />
          <IconButton label="Remove bullet" onClick={() => remove(i)}>
            <X />
          </IconButton>
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="justify-self-start"
        disabled={value.length >= max}
        onClick={() => add(value.length)}
      >
        <Plus className="size-4" /> {addLabel}
      </Button>
    </div>
  );
}

/** Chips. Enter or comma adds; Backspace on empty input removes the last chip; duplicates ignored. */
export function TagInput({
  value,
  onChange,
  placeholder,
  max = RESUME_LIMITS.tags,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  max?: number;
}) {
  const [draft, setDraft] = useState("");

  function addTags(raw: string) {
    const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
    setDraft("");
    if (parts.length === 0) return;
    const seen = new Set(value.map((v) => v.toLowerCase()));
    const next = [...value];
    for (const p of parts) {
      if (next.length >= max) break;
      const tag = p.slice(0, RESUME_LIMITS.tag);
      if (!seen.has(tag.toLowerCase())) {
        seen.add(tag.toLowerCase());
        next.push(tag);
      }
    }
    onChange(next);
  }

  return (
    <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-input px-2 py-1.5 shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
      {value.map((tag, i) => (
        <span key={tag} className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-xs">
          {tag}
          <button
            type="button"
            aria-label={`Remove ${tag}`}
            onClick={() => onChange(removeAt(value, i))}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        value={draft}
        disabled={value.length >= max}
        placeholder={value.length ? "" : placeholder}
        className="min-w-24 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        onChange={(e) => (e.target.value.includes(",") ? addTags(e.target.value) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            addTags(draft);
          } else if (e.key === "Backspace" && draft === "" && value.length > 0) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => addTags(draft)}
      />
    </div>
  );
}