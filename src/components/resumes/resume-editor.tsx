"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  Save,
  ScanSearch,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, IconButton, selectClass } from "@/components/resumes/fields";
import {
  PersonalEditor,
  SectionFields,
  type Update,
} from "@/components/resumes/section-editors";
import { ResumePreview } from "@/components/resumes/resume-preview";
import { cn } from "@/lib/utils";
import { contentOf, moveItem } from "@/lib/resume-defaults";
import {
  RESUME_LIMITS as L,
  RESUME_SECTION_LABELS,
  RESUME_TEMPLATES,
  RESUME_TEMPLATE_LABELS,
  type ResumeSection,
  type ResumeTemplate,
} from "@/lib/resume-constants";
import type { ResumeContent } from "@/lib/validations/resume";
import type { ResumeDTO } from "@/lib/resume-types";

type ErrorBody = {
  error?: string;
  issues?: { path?: (string | number)[]; message?: string }[];
};

function describeError(body: ErrorBody): string {
  const issue = body.issues?.[0];
  if (!issue) return body.error ?? "Couldn't save the resume";
  const where = (issue.path ?? [])
    .map((p) =>
      typeof p === "number"
        ? `#${p + 1}`
        : (RESUME_SECTION_LABELS[p as ResumeSection] ?? p),
    )
    .join(" › ");
  return where
    ? `${where}: ${issue.message}`
    : (issue.message ?? "Validation failed");
}

export function ResumeEditor({ initial }: { initial: ResumeDTO }) {
  const router = useRouter();
  const [resume, setResume] = useState<ResumeDTO>(initial);
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify(contentOf(initial)),
  );
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [openingAts, setOpeningAts] = useState(false);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [collapsed, setCollapsed] = useState<Set<ResumeSection>>(
    () => new Set(),
  );

  const content = contentOf(resume);
  const dirty = JSON.stringify(content) !== savedSnapshot;

  const update: Update = (key, value) =>
    setResume((r) => ({
      ...r,
      ...({ [key]: value } as Pick<ResumeContent, typeof key>),
    }));

  /** Returns true if the resume was saved. */
  async function save(): Promise<boolean> {
    if (saving) return false;
    const sent = resume;
    setSaving(true);
    try {
      const res = await fetch(`/api/resumes/${sent.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...contentOf(sent),
          baseUpdatedAt: sent.updatedAt,
        }),
      });
      const body = await res.json().catch(() => ({}));

      if (res.status === 409) {
        toast.error(body.error ?? "This resume was changed somewhere else.", {
          description: "Reloading will discard your unsaved edits here.",
          duration: 15000,
          action: { label: "Reload", onClick: () => window.location.reload() },
        });
        return false;
      }
      if (!res.ok) {
        toast.error(describeError(body));
        return false;
      }

      const saved: ResumeDTO = body.resume;
      setSavedSnapshot(JSON.stringify(contentOf(saved)));
      // If nothing was typed while saving, take the server's (trimmed/normalised) copy.
      // Otherwise keep the new edits and only take the new updatedAt.
      setResume((current) =>
        current === sent ? saved : { ...current, updatedAt: saved.updatedAt },
      );
      toast.success("Resume saved");
      return true;
    } catch {
      toast.error("Network error: couldn't save");
      return false;
    } finally {
      setSaving(false);
    }
  }

  /** Saves first if needed, then downloads the server-rendered PDF of the saved version. */
  async function downloadPdf() {
    if (downloading || saving) return;
    setDownloading(true);
    try {
      if (dirty && !(await save())) return;

      const res = await fetch(`/api/resumes/${resume.id}/pdf`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        toast.error(body.error ?? "Couldn't create the PDF");
        return;
      }
      const blob = await res.blob();
      const name =
        /filename="([^"]+)"/.exec(
          res.headers.get("Content-Disposition") ?? "",
        )?.[1] ?? "resume.pdf";

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      toast.error("Network error: couldn't download the PDF");
    } finally {
      setDownloading(false);
    }
  }

  /** Saves first if needed (the ATS check reads the saved PDF), then opens it. */
  async function openAts() {
    if (openingAts || saving) return;
    setOpeningAts(true);
    try {
      if (dirty && !(await save())) return;
      router.push(`/resumes/${resume.id}/ats`);
    } finally {
      setOpeningAts(false);
    }
  }

  // Ctrl/Cmd + S saves. The ref always points at the latest save().
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Warn before closing/reloading the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function toggleCollapsed(s: ResumeSection) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });
  }

  function toggleHidden(s: ResumeSection) {
    update(
      "hiddenSections",
      resume.hiddenSections.includes(s)
        ? resume.hiddenSections.filter((x) => x !== s)
        : [...resume.hiddenSections, s],
    );
  }

  const busy = saving || downloading || openingAts;

  return (
    <div className="space-y-6">
      {/* Toolbar (sticks under the app header) */}
      <div className="sticky top-14 z-20 -mx-6 flex flex-wrap items-center gap-3 border-b bg-background/95 px-6 py-3 backdrop-blur">
        <Link
          href="/resumes"
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Resumes
        </Link>
        <Input
          aria-label="Resume title"
          value={resume.title}
          maxLength={L.title}
          onChange={(e) => update("title", e.target.value)}
          className="h-9 min-w-0 max-w-xs flex-1 font-medium"
        />
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {saving ? "Saving…" : dirty ? "Unsaved changes" : "All changes saved"}
        </span>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="flex rounded-md border p-0.5 lg:hidden">
            {(["edit", "preview"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={cn(
                  "rounded px-3 py-1 text-sm capitalize",
                  view === v ? "bg-muted font-medium" : "text-muted-foreground",
                )}
              >
                {v}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            onClick={() => void openAts()}
            disabled={busy}
            title={
              dirty ? "Saves your changes, then runs the ATS check" : "ATS check"
            }
          >
            <ScanSearch className="size-4" />{" "}
            {openingAts ? "Opening…" : "ATS check"}
          </Button>
          <Button
            variant="outline"
            onClick={() => void downloadPdf()}
            disabled={busy}
            title={
              dirty ? "Saves your changes, then downloads" : "Download PDF"
            }
          >
            <Download className="size-4" /> {downloading ? "Preparing…" : "PDF"}
          </Button>
          <Button
            onClick={() => void save()}
            disabled={saving || !dirty}
            title="Save (Ctrl+S)"
          >
            <Save className="size-4" /> {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      {/* minmax(0,1fr): columns may shrink below their content, so nothing overflows */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* ── Form ── */}
        <div
          className={cn(
            "min-w-0 space-y-4 [&_*]:min-w-0",
            view === "preview" && "hidden lg:block",
          )}
        >
          <section className="grid min-w-0 gap-4 rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold">Basics</h2>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <Field label="Target role" hint="Only for you, not printed">
                <Input
                  value={resume.targetRole}
                  maxLength={L.short}
                  placeholder="Frontend intern"
                  onChange={(e) => update("targetRole", e.target.value)}
                />
              </Field>
              <Field label="Template" hint="Changes the PDF layout">
                <select
                  className={selectClass}
                  value={resume.template}
                  onChange={(e) =>
                    update("template", e.target.value as ResumeTemplate)
                  }
                >
                  {RESUME_TEMPLATES.map((t) => (
                    <option key={t} value={t}>
                      {RESUME_TEMPLATE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </section>

          <section className="grid min-w-0 gap-4 rounded-xl border bg-card p-4">
            <h2 className="text-sm font-semibold">Personal info</h2>
            <PersonalEditor
              value={resume.personal}
              onChange={(v) => update("personal", v)}
            />
          </section>

          {resume.sectionOrder.map((s, i) => {
            const hidden = resume.hiddenSections.includes(s);
            const isCollapsed = collapsed.has(s);
            return (
              <section key={s} className="min-w-0 rounded-xl border bg-card">
                <div className="flex items-center gap-1 px-4 py-2">
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    onClick={() => toggleCollapsed(s)}
                    className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left text-sm font-semibold"
                  >
                    <ChevronDown
                      className={cn(
                        "size-4 shrink-0 transition-transform",
                        isCollapsed && "-rotate-90",
                      )}
                    />
                    <span
                      className={cn("truncate", hidden && "text-muted-foreground")}
                    >
                      {RESUME_SECTION_LABELS[s]}
                    </span>
                    {hidden && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-normal uppercase tracking-wide text-muted-foreground">
                        Hidden
                      </span>
                    )}
                  </button>
                  <IconButton
                    label={hidden ? "Show in resume" : "Hide from resume"}
                    onClick={() => toggleHidden(s)}
                  >
                    {hidden ? <EyeOff /> : <Eye />}
                  </IconButton>
                  <IconButton
                    label="Move section up"
                    disabled={i === 0}
                    onClick={() =>
                      update(
                        "sectionOrder",
                        moveItem(resume.sectionOrder, i, i - 1),
                      )
                    }
                  >
                    <ArrowUp />
                  </IconButton>
                  <IconButton
                    label="Move section down"
                    disabled={i === resume.sectionOrder.length - 1}
                    onClick={() =>
                      update(
                        "sectionOrder",
                        moveItem(resume.sectionOrder, i, i + 1),
                      )
                    }
                  >
                    <ArrowDown />
                  </IconButton>
                </div>
                {!isCollapsed && (
                  <div className="min-w-0 border-t p-4">
                    <SectionFields
                      section={s}
                      resume={content}
                      update={update}
                    />
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* ── Preview ── */}
        <div
          className={cn(
            "min-w-0",
            view === "edit" && "hidden lg:block",
          )}
        >
          <div className="overflow-x-hidden lg:sticky lg:top-32 lg:max-h-[calc(100vh-9rem)] lg:overflow-y-auto lg:pr-1 [&_img]:h-auto [&_img]:max-w-full">
            <ResumePreview resume={content} />
          </div>
        </div>
      </div>
    </div>
  );
}