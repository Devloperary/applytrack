"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, FileText, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RESUME_TEMPLATE_LABELS } from "@/lib/resume-constants";
import type { ResumeListItemDTO } from "@/lib/resume-types";

const dateTimeFmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });

export function NewResumeButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    const res = await fetch("/api/resumes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      toast.error(body.error ?? "Couldn't create a resume");
      return;
    }
    router.push(`/resumes/${body.resume.id}`);
  }

  return (
    <Button onClick={create} disabled={busy}>
      <Plus className="size-4" /> {busy ? "Creating…" : "New resume"}
    </Button>
  );
}

export function ResumeList({ resumes }: { resumes: ResumeListItemDTO[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  // Two-step delete resets after 4 s, like the application panel
  useEffect(() => {
    if (!confirmId) return;
    const timer = setTimeout(() => setConfirmId(null), 4000);
    return () => clearTimeout(timer);
  }, [confirmId]);

  async function duplicate(id: string) {
    setBusyId(id);
    const res = await fetch(`/api/resumes/${id}/duplicate`, { method: "POST" });
    const body = await res.json().catch(() => ({}));
    setBusyId(null);
    if (!res.ok) {
      toast.error(body.error ?? "Couldn't duplicate the resume");
      return;
    }
    toast.success("Resume duplicated");
    router.refresh();
  }

  async function remove(r: ResumeListItemDTO) {
    if (confirmId !== r.id) {
      setConfirmId(r.id);
      return;
    }
    setConfirmId(null);
    setBusyId(r.id);
    const res = await fetch(`/api/resumes/${r.id}`, { method: "DELETE" });
    setBusyId(null);
    if (!res.ok) {
      toast.error("Couldn't delete the resume");
      return;
    }
    toast.success("Resume deleted");
    router.refresh();
  }

  if (resumes.length === 0) {
    return (
      <div className="grid place-items-center gap-3 rounded-xl border border-dashed py-16 text-center">
        <FileText className="size-8 text-muted-foreground" />
        <div>
          <p className="font-medium">No resumes yet</p>
          <p className="text-sm text-muted-foreground">
            Create one, then duplicate it for each kind of role you apply to.
          </p>
        </div>
        <NewResumeButton />
      </div>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {resumes.map((r) => {
        const confirming = confirmId === r.id;
        return (
          <li key={r.id} className="flex flex-col gap-4 rounded-xl border bg-card p-4">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
                <FileText className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <Link href={`/resumes/${r.id}`} className="block truncate font-medium hover:underline">
                  {r.title}
                </Link>
                <p className="truncate text-sm text-muted-foreground">{r.targetRole || "No target role"}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>{RESUME_TEMPLATE_LABELS[r.template]}</span>
              <span>
                Updated{" "}
                <time dateTime={r.updatedAt} suppressHydrationWarning>
                  {dateTimeFmt.format(new Date(r.updatedAt))}
                </time>
              </span>
              {r.linkedApplications > 0 && (
                <span>
                  Used in {r.linkedApplications} application{r.linkedApplications === 1 ? "" : "s"}
                </span>
              )}
            </div>

            <div className="mt-auto flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => router.push(`/resumes/${r.id}`)}>
                Edit
              </Button>
              <Button size="sm" variant="outline" disabled={busyId === r.id} onClick={() => duplicate(r.id)}>
                <Copy className="size-4" /> Duplicate
              </Button>
              <Button
                size="sm"
                variant={confirming ? "destructive" : "ghost"}
                disabled={busyId === r.id}
                onClick={() => remove(r)}
                className="ml-auto"
              >
                <Trash2 className="size-4" />
                {confirming
                  ? r.linkedApplications > 0
                    ? `Unlinks ${r.linkedApplications} app${r.linkedApplications === 1 ? "" : "s"}. Confirm`
                    : "Click again to confirm"
                  : "Delete"}
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}