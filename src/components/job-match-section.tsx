"use client";

import { useEffect, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { MatchDTO } from "@/lib/validations/match";

export function JobMatchSection({ applicationId }: { applicationId: string }) {
  const [match, setMatch] = useState<MatchDTO | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/applications/${applicationId}/match`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { match: MatchDTO | null; lastResumeText: string }) => {
        if (cancelled) return;
        setMatch(d.match);
        setResumeText(d.lastResumeText);
        setEditing(!d.match);
      })
      .catch(() => !cancelled && setEditing(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [applicationId]);

  async function run() {
    setRunning(true);
    try {
      const res = await fetch(`/api/applications/${applicationId}/match`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(body.issues?.[0]?.message ?? body.error ?? "Match failed. Check the terminal.");
        return;
      }
      setMatch(body.match);
      setEditing(false);
      toast.success("Match ready");
    } finally {
      setRunning(false);
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="size-4" /> Job match
        </h3>
        {match && !editing && (
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            Re-run
          </Button>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <>
          {editing && (
            <div className="space-y-2">
              <Label htmlFor={`resume-${applicationId}`}>Your resume (plain text)</Label>
              <Textarea
                id={`resume-${applicationId}`}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                rows={8}
                className="text-xs"
                placeholder="Paste your resume text here. It's remembered for your next match."
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={run} disabled={running || resumeText.trim().length < 100}>
                  {running ? (
                    <>
                      <Loader2 className="size-4 animate-spin" /> Analysing…
                    </>
                  ) : (
                    "Check match"
                  )}
                </Button>
                {match && (
                  <Button size="sm" variant="ghost" onClick={() => setEditing(false)} disabled={running}>
                    Cancel
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">Compares against this application&apos;s job description.</p>
            </div>
          )}

          {match && !editing && <MatchResultView match={match} />}
        </>
      )}
    </section>
  );
}

function MatchResultView({ match }: { match: MatchDTO }) {
  const tone =
    match.score >= 75 ? "text-emerald-600" : match.score >= 50 ? "text-amber-600" : "text-red-600";

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <div className="flex items-center gap-4">
        <span className={cn("text-4xl font-semibold tabular-nums", tone)}>{match.score}</span>
        <p className="text-sm text-muted-foreground">{match.summary}</p>
      </div>

      <Chips title="Matched skills" items={match.matchedSkills} className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" />
      <Chips title="Missing keywords" items={match.missingKeywords} className="bg-red-500/10 text-red-700 dark:text-red-400" />

      {match.bulletSuggestions.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Bullet improvements</p>
          {match.bulletSuggestions.map((b, i) => (
            <div key={i} className="space-y-1 rounded-md bg-muted/50 p-3 text-sm">
              <p className="text-muted-foreground line-through decoration-muted-foreground/40">{b.original}</p>
              <p>{b.improved}</p>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        AI estimate, not a guarantee · {new Date(match.createdAt).toLocaleDateString("en-IN")}
      </p>
    </div>
  );
}

function Chips({ title, items, className }: { title: string; items: string[]; className: string }) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((s) => (
          <span key={s} className={cn("rounded-md px-2 py-0.5 text-xs", className)}>
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}