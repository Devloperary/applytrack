"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { CompanyAvatar } from "@/components/application-card";
import { JobMatchSection } from "@/components/job-match-section";
import { ReminderSection } from "@/components/reminder-section";
import { cn } from "@/lib/utils";
import {
  STATUSES,
  STATUS_LABELS,
  STATUS_DOT,
  type Status,
} from "@/lib/constants";
import type { FullApplication, TimelineEntry } from "@/lib/types";
import type { ApplicationResumeDTO, ResumeOptionDTO } from "@/lib/resume-types";

type Props = {
  id: string | null;
  columnCounts: Record<Status, number>;
  onClose: () => void;
  onChanged: () => void;
};

const TABS = [
  { key: "details", label: "Details" },
  { key: "match", label: "Job match" },
  { key: "activity", label: "Activity" },
] as const;
type Tab = (typeof TABS)[number]["key"];

export function ApplicationSheet({
  id,
  columnCounts,
  onClose,
  onChanged,
}: Props) {
  return (
    <Sheet open={id !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {/* key={id} gives each application a fresh panel */}
        {id && (
          <SheetBody
            key={id}
            id={id}
            columnCounts={columnCounts}
            onClose={onClose}
            onChanged={onChanged}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";
const dateTimeFmt = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
});
const dateFmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });

function SheetBody({
  id,
  columnCounts,
  onClose,
  onChanged,
}: Props & { id: string }) {
  const [app, setApp] = useState<FullApplication | null>(null);
  const [resumeData, setResumeData] = useState<ApplicationResumeDTO | null>(null);
  const [tab, setTab] = useState<Tab>("details");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Bumped after a status change so the reminder list reloads
  // (moving to Applied creates a follow-up; later stages close it)
  const [reminderKey, setReminderKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      const res = await fetch(`/api/applications/${id}`);
      if (!active) return;
      if (!res.ok) {
        toast.error("Couldn't load this application");
        return;
      }
      setApp(await res.json());
    }

    void load();
    return () => {
      active = false;
    };
  }, [id]);

  // Linked resume + resume list, shared by the Details picker and Job match
  useEffect(() => {
    let active = true;

    async function loadResumes() {
      const res = await fetch(`/api/applications/${id}/resume`);
      if (!active) return;
      if (!res.ok) {
        setResumeData({ resumeVersionId: null, resumes: [] });
        return;
      }
      setResumeData(await res.json());
    }

    void loadResumes();
    return () => {
      active = false;
    };
  }, [id]);

  // If "Click again to confirm" isn't clicked within 4 s, go back to "Delete"
  useEffect(() => {
    if (!confirmDelete) return;
    const timer = setTimeout(() => setConfirmDelete(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmDelete]);

  if (!app) {
    return (
      <>
        <SheetHeader>
          <SheetTitle>Loading…</SheetTitle>
          <SheetDescription className="sr-only">
            Loading application details
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-3 px-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      </>
    );
  }

  // Lets the job-description box in the "Job match" tab belong to the same form
  const formId = `application-form-${id}`;

  async function onSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const v = (k: string) => String(fd.get(k) ?? "").trim();

    setSaving(true);
    const res = await fetch(`/api/applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company: v("company"),
        role: v("role"),
        jobUrl: v("jobUrl"),
        location: v("location"),
        compensation: v("compensation"),
        source: v("source"),
        deadline: v("deadline") || null,
        description: v("description"),
        notes: v("notes"),
        recruiter: {
          name: v("recruiterName"),
          email: v("recruiterEmail"),
          linkedin: v("recruiterLinkedin"),
        },
      }),
    });
    setSaving(false);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      toast.error(body.issues?.[0]?.message ?? "Couldn't save changes");
      return;
    }
    setApp(await res.json());
    toast.success("Changes saved");
    onChanged();
  }

  async function changeStatus(status: Status) {
    if (!app || status === app.status) return;
    const previous = app.status;
    setApp({ ...app, status }); // show the new status straight away

    const res = await fetch(`/api/applications/${id}/move`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, order: columnCounts[status] }), // goes to the bottom of the column
    });
    if (!res.ok) {
      setApp((a) => (a ? { ...a, status: previous } : a));
      toast.error("Couldn't change status");
      return;
    }
    toast.success(`Moved to ${STATUS_LABELS[status]}`);
    const updated = await fetch(`/api/applications/${id}`);
    if (updated.ok) setApp(await updated.json());
    setReminderKey((k) => k + 1);
    onChanged();
  }

  // Optimistic: show the new link straight away, roll back on failure
  async function linkResume(next: string | null) {
    if (!resumeData || next === resumeData.resumeVersionId) return;
    const previous = resumeData.resumeVersionId;
    setResumeData({ ...resumeData, resumeVersionId: next });

    const res = await fetch(`/api/applications/${id}/resume`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resumeVersionId: next }),
    });
    if (!res.ok) {
      setResumeData((d) => (d ? { ...d, resumeVersionId: previous } : d));
      const body = await res.json().catch(() => ({}));
      toast.error(body.error ?? "Couldn't update the linked resume");
      return;
    }
    toast.success(next ? "Resume linked" : "Resume unlinked");
    const updated = await fetch(`/api/applications/${id}`); // timeline has a new note
    if (updated.ok) setApp(await updated.json());
  }

  async function onDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    const res = await fetch(`/api/applications/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Couldn't delete the application");
      return;
    }
    toast.success("Application deleted");
    onClose();
    onChanged();
  }

  return (
    <>
      <SheetHeader className="border-b">
        <div className="flex items-start gap-3 pr-8">
          <CompanyAvatar name={app.company} size="lg" />
          <div className="min-w-0">
            <SheetTitle className="truncate">{app.company}</SheetTitle>
            <SheetDescription className="truncate">{app.role}</SheetDescription>
          </div>
        </div>
        <div className="flex items-center gap-2 pt-2">
          <span
            className={cn(
              "size-2 shrink-0 rounded-full",
              STATUS_DOT[app.status],
            )}
          />
          <select
            aria-label="Status"
            value={app.status}
            onChange={(e) => changeStatus(e.target.value as Status)}
            className={cn(selectClass, "w-auto")}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          {app.jobUrl && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                window.open(app.jobUrl!, "_blank", "noopener,noreferrer")
              }
            >
              <ExternalLink className="size-4" /> Job posting
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Added {dateFmt.format(new Date(app.createdAt))}
          {app.appliedAt &&
            ` · Applied ${dateFmt.format(new Date(app.appliedAt))}`}
        </p>
      </SheetHeader>

      <div
        role="tablist"
        aria-label="Application sections"
        className="sticky top-0 z-10 flex gap-1 border-b bg-background px-4"
      >
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "-mb-px border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              tab === t.key
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* All tabs stay mounted (only hidden) so unsaved edits survive switching tabs */}

      {/* ── Details ── */}
      <div
        role="tabpanel"
        className={cn(
          "flex flex-col gap-8 px-4 py-6",
          tab !== "details" && "hidden",
        )}
      >
        <ResumeLinkField
          value={resumeData?.resumeVersionId ?? null}
          resumes={resumeData?.resumes ?? null}
          onChange={linkResume}
        />

        <form id={formId} onSubmit={onSave} className="grid gap-4">
          <SectionTitle>Details</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company">
              <Input name="company" defaultValue={app.company} required />
            </Field>
            <Field label="Role">
              <Input name="role" defaultValue={app.role} required />
            </Field>
          </div>
          <Field label="Job URL">
            <Input name="jobUrl" type="url" defaultValue={app.jobUrl ?? ""} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Location">
              <Input name="location" defaultValue={app.location ?? ""} />
            </Field>
            <Field label="Salary / Stipend">
              <Input
                name="compensation"
                defaultValue={app.compensation ?? ""}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Deadline">
              <Input
                name="deadline"
                type="date"
                defaultValue={app.deadline ? app.deadline.slice(0, 10) : ""}
              />
            </Field>
            <Field label="Source">
              <Input
                name="source"
                placeholder="LinkedIn, referral…"
                defaultValue={app.source ?? ""}
              />
            </Field>
          </div>

          <SectionTitle>Recruiter</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <Input
                name="recruiterName"
                defaultValue={app.recruiter?.name ?? ""}
              />
            </Field>
            <Field label="Email">
              <Input
                name="recruiterEmail"
                type="email"
                defaultValue={app.recruiter?.email ?? ""}
              />
            </Field>
          </div>
          <Field label="LinkedIn">
            <Input
              name="recruiterLinkedin"
              defaultValue={app.recruiter?.linkedin ?? ""}
            />
          </Field>

          <SectionTitle>Notes</SectionTitle>
          <Field label="Personal notes">
            <Textarea name="notes" rows={3} defaultValue={app.notes ?? ""} />
          </Field>

          <Button
            type="submit"
            disabled={saving}
            className="justify-self-start"
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </form>

        <section className="grid gap-2 rounded-lg border border-rose-200 p-4">
          <p className="text-sm font-medium">Delete application</p>
          <p className="text-xs text-muted-foreground">
            This permanently removes the application, its timeline and its
            reminders.
          </p>
          <Button
            variant="destructive"
            size="sm"
            onClick={onDelete}
            className="justify-self-start"
          >
            <Trash2 className="size-4" />
            {confirmDelete ? "Click again to confirm" : "Delete"}
          </Button>
        </section>
      </div>

      {/* ── Job match ── */}
      <div
        role="tabpanel"
        className={cn("flex flex-col gap-6 px-4 py-6", tab !== "match" && "hidden")}
      >
        <div className="grid gap-3">
          <Field label="Job description">
            {/* form={formId} makes this box part of the Details form */}
            <Textarea
              form={formId}
              name="description"
              rows={8}
              placeholder="Paste the job description here, then save it before running a match."
              defaultValue={app.description ?? ""}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              form={formId}
              size="sm"
              variant="outline"
              disabled={saving}
            >
              {saving ? "Saving…" : "Save description"}
            </Button>
            <p className="text-xs text-muted-foreground">
              The match uses the saved description.
            </p>
          </div>
        </div>
        <JobMatchSection
          key={id}
          applicationId={id}
          resumes={resumeData?.resumes ?? null}
          linkedResumeId={resumeData?.resumeVersionId ?? null}
        />
      </div>

      {/* ── Activity ── */}
      <div
        role="tabpanel"
        className={cn(
          "flex p-4 flex-col gap-6 py-6",
          tab !== "activity" && "hidden",
        )}
      >
        <ReminderSection
          key={reminderKey}
          applicationId={id}
          onChanged={onChanged}
        />
        <section className="grid gap-4 px-4">
          <SectionTitle>Timeline</SectionTitle>
          <Timeline entries={app.timeline} />
        </section>
      </div>
    </>
  );
}

function ResumeLinkField({
  value,
  resumes,
  onChange,
}: {
  value: string | null;
  resumes: ResumeOptionDTO[] | null;
  onChange: (id: string | null) => void;
}) {
  return (
    <section className="grid gap-2">
      <SectionTitle>Resume used</SectionTitle>
      <div className="flex items-center gap-2">
        <select
          aria-label="Resume used for this application"
          className={selectClass}
          value={value ?? ""}
          disabled={resumes === null}
          onChange={(e) => onChange(e.target.value || null)}
        >
          <option value="">{resumes === null ? "Loading…" : "No resume linked"}</option>
          {(resumes ?? []).map((r) => (
            <option key={r.id} value={r.id}>
              {r.title || "Untitled resume"}
              {r.targetRole ? ` — ${r.targetRole}` : ""}
            </option>
          ))}
        </select>
        {value ? (
          <Link
            href={`/resumes/${value}`}
            className="shrink-0 text-sm text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
          >
            Open
          </Link>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">
        {resumes && resumes.length === 0 ? (
          <>
            No resumes yet.{" "}
            <Link href="/resumes" className="underline underline-offset-2">
              Create one in Resumes
            </Link>
            .
          </>
        ) : (
          "Saved straight away. Job match uses this resume by default."
        )}
      </p>
    </section>
  );
}

function Timeline({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0)
    return <p className="text-sm text-muted-foreground">No activity yet.</p>;

  return (
    <ol className="space-y-4 border-l pl-5">
      {[...entries].reverse().map((t, i) => (
        <li key={i} className="relative">
          <span
            className={cn(
              "absolute -left-[25.5px] top-1.5 size-2.5 rounded-full ring-4 ring-background",
              t.to ? STATUS_DOT[t.to] : "bg-muted-foreground",
            )}
          />
          <p className="text-sm">
            {t.type === "created" && t.to && (
              <>
                Added to <b>{STATUS_LABELS[t.to]}</b>
              </>
            )}
            {t.type === "status_change" && t.from && t.to && (
              <>
                Moved from <b>{STATUS_LABELS[t.from]}</b> to{" "}
                <b>{STATUS_LABELS[t.to]}</b>
              </>
            )}
            {t.type === "note" && (t.note ?? "Note")}
          </p>
          <p className="text-xs text-muted-foreground">
            {dateTimeFmt.format(new Date(t.at))}
          </p>
        </li>
      ))}
    </ol>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </h3>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}