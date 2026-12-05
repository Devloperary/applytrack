"use client";

import { AlertTriangle, ArrowLeft, CheckCircle2, Info, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { checkResume, matchKeywords, runParseTest, type AtsFinding, type AtsLevel } from "@/lib/ats";
import { extractPdfText } from "@/lib/pdf-text";
import { resumeToText } from "@/lib/resume-text";
import type { ResumeDTO } from "@/lib/resume-types";

type Loaded = { resume: ResumeDTO; text: string; numPages: number };
type AppOption = { id: string; label: string };

const ICON = { pass: CheckCircle2, info: Info, warn: AlertTriangle, error: XCircle };
const COLOR: Record<AtsLevel, string> = {
  pass: "text-emerald-600",
  info: "text-sky-600",
  warn: "text-amber-600",
  error: "text-red-600",
};

function Findings({ items }: { items: AtsFinding[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item, i) => {
        const Icon = ICON[item.level];
        return (
          <li key={i} className="flex gap-2 text-sm">
            <Icon className={`mt-0.5 size-4 shrink-0 ${COLOR[item.level]}`} />
            <div>
              <p className="font-medium">{item.title}</p>
              {item.detail ? <p className="text-muted-foreground">{item.detail}</p> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

export function AtsChecker({ resumeId }: { resumeId: string }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [jd, setJd] = useState("");
  const [apps, setApps] = useState<AppOption[]>([]);
  const [loadingJd, setLoadingJd] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch(`/api/resumes/${resumeId}`);
        if (!r.ok) throw new Error(r.status === 404 ? "Resume not found" : `Couldn't load resume (${r.status})`);
        const { resume } = (await r.json()) as { resume: ResumeDTO };

        const p = await fetch(`/api/resumes/${resumeId}/pdf?inline=1`);
        if (!p.ok) throw new Error(`Couldn't build the PDF (${p.status})`);
        const { text, numPages } = await extractPdfText(await p.arrayBuffer(), 10);

        if (!cancelled) setData({ resume, text, numPages });
      } catch (e) {
        console.error("[ats] load failed", e);
        if (!cancelled) setError(e instanceof Error ? e.message : "Something went wrong");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [resumeId]);

  useEffect(() => {
    fetch("/api/applications")
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        const list: unknown[] = Array.isArray(body) ? body : (body?.applications ?? []);
        setApps(
          list.flatMap((a) => {
            const x = a as { id?: string; _id?: string; company?: string; role?: string };
            const id = x.id ?? x._id;
            return id ? [{ id, label: `${x.company ?? "Untitled"}: ${x.role ?? ""}` }] : [];
          }),
        );
      })
      .catch(() => {});
  }, []);

  async function loadFromApp(appId: string) {
    if (!appId) return;
    setLoadingJd(true);
    try {
      const r = await fetch(`/api/applications/${appId}`);
      const body = await r.json();
      const app = body?.application ?? body;
      const d = typeof app?.description === "string" ? app.description : "";
      if (!d.trim()) toast.error("That application has no job description saved");
      else setJd(d);
    } catch {
      toast.error("Couldn't load that application");
    } finally {
      setLoadingJd(false);
    }
  }

  const expected = useMemo(() => (data ? resumeToText(data.resume) : ""), [data]);
  const parse = useMemo(
    () => (data ? runParseTest(expected, data.text, data.resume) : null),
    [data, expected],
  );
  const checks = useMemo(() => (data ? checkResume(data.resume, data.numPages) : []), [data]);
  const keywords = useMemo(() => matchKeywords(jd, data?.text ?? ""), [jd, data]);

  const backLink = (
    <Link
      href={`/resumes/${resumeId}`}
      className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-4" /> Back to editor
    </Link>
  );

  if (error) {
    return (
      <div className="space-y-4">
        {backLink}
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  if (!data || !parse) {
    return (
      <div className="space-y-4">
        {backLink}
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Building the PDF and reading it like an ATS…
        </p>
      </div>
    );
  }

  const issues = checks.filter((c) => c.level === "error" || c.level === "warn").length;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        {backLink}
        <h1 className="text-xl font-semibold">ATS check: {data.resume.title}</h1>
        <p className="text-sm text-muted-foreground">
          Checks the last <strong>saved</strong> version. Scores are estimates; real ATSs differ.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Parse test" value={pct(parse.coverage)} hint="Words readable from the PDF" />
        <Stat
          label="Keyword match"
          value={keywords.score === null ? "—" : pct(keywords.score)}
          hint={keywords.score === null ? "Add a job description below" : "Required count double"}
        />
        <Stat label="Issues" value={String(issues)} hint="Errors and warnings" />
      </div>

      <section className="space-y-3 rounded-lg border p-4">
        <h2 className="font-medium">Parse test</h2>
        <Findings items={parse.findings} />
        {parse.missing.length ? (
          <p className="text-xs text-muted-foreground">
            Not found in PDF text: {parse.missing.join(", ")}
          </p>
        ) : null}
      </section>

      <section className="space-y-3 rounded-lg border p-4">
        <h2 className="font-medium">Formatting and content</h2>
        <Findings items={checks} />
      </section>

      <section className="space-y-3 rounded-lg border p-4">
        <h2 className="font-medium">Keyword match</h2>

        {apps.length ? (
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor="ats-app">Load from application</Label>
            <select
              id="ats-app"
              defaultValue=""
              disabled={loadingJd}
              onChange={(e) => void loadFromApp(e.target.value)}
              className="h-9 rounded-md border bg-background px-2 text-sm"
            >
              <option value="">Choose…</option>
              {apps.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
            {loadingJd ? <Loader2 className="size-4 animate-spin text-muted-foreground" /> : null}
          </div>
        ) : null}

        <Textarea
          value={jd}
          onChange={(e) => setJd(e.target.value)}
          placeholder="Paste a job description…"
          className="min-h-40"
        />

        {jd.trim() && !keywords.items.length ? (
          <p className="text-sm text-muted-foreground">No recognisable skills found in this description.</p>
        ) : null}

        {keywords.items.length ? (
          <div className="space-y-3">
            {(["required", "nice"] as const).map((group) => {
              const list = keywords.items.filter((k) => (group === "required") === k.required);
              if (!list.length) return null;
              return (
                <div key={group} className="space-y-1.5">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {group === "required" ? "Required" : "Nice to have"}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {list.map((k) => (
                      <span
                        key={k.term}
                        className={
                          k.found
                            ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "rounded-full bg-red-100 px-2.5 py-0.5 text-xs text-red-800 dark:bg-red-950 dark:text-red-300"
                        }
                      >
                        {k.found ? "✓ " : "✗ "}
                        {k.term}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
            <p className="text-xs text-muted-foreground">
              Only add missing keywords you genuinely have. For an AI review, use Job match on the application.
            </p>
          </div>
        ) : null}
      </section>
    </div>
  );
}