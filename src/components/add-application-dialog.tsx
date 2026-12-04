"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { STATUSES, STATUS_LABELS } from "@/lib/constants";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function AddApplicationDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: string) => {
      const v = String(fd.get(k) ?? "").trim();
      return v === "" ? undefined : v;
    };

    setPending(true);
    setError(null);
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company: get("company"),
        role: get("role"),
        jobUrl: get("jobUrl"),
        location: get("location"),
        compensation: get("compensation"),
        deadline: get("deadline"),
        status: get("status"),
      }),
    });
    setPending(false);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.issues?.[0]?.message ?? body.error ?? "Something went wrong");
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="size-4" /> Add application
      </Button>

      <Dialog open={open} onOpenChange={(v) => { setOpen(v); setError(null); }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New application</DialogTitle>
            <DialogDescription>Add a job or internship you want to track.</DialogDescription>
          </DialogHeader>

          <form onSubmit={onSubmit} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Company *"><Input name="company" placeholder="Google" required /></Field>
              <Field label="Role *"><Input name="role" placeholder="SWE Intern" required /></Field>
            </div>
            <Field label="Job URL"><Input name="jobUrl" type="url" placeholder="https://..." /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Location"><Input name="location" placeholder="Bengaluru / Remote" /></Field>
              <Field label="Salary / Stipend"><Input name="compensation" placeholder="₹50k/month" /></Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Deadline"><Input name="deadline" type="date" /></Field>
              <Field label="Status">
                <select name="status" defaultValue="wishlist" className={selectClass}>
                  {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
              </Field>
            </div>

            {error && <p className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={pending}>{pending ? "Saving..." : "Save application"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}