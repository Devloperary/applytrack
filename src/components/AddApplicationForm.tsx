"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { STATUSES, STATUS_LABELS } from "@/lib/constants";

export default function AddApplicationForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    setPending(true);
    setError(null);

    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company: fd.get("company"),
        role: fd.get("role"),
        jobUrl: fd.get("jobUrl") || undefined,
        deadline: fd.get("deadline") || undefined,
        status: fd.get("status"),
      }),
    });

    setPending(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Something went wrong");
      return;
    }
    form.reset();
    router.refresh(); // re-run the server component to show the new card
  }

  const input = "rounded-md border border-gray-300 px-3 py-2 text-sm";

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-2 rounded-lg bg-white p-4 shadow-sm">
      <input name="company" placeholder="Company" required className={input} />
      <input name="role" placeholder="Role" required className={input} />
      <input name="jobUrl" type="url" placeholder="Job URL" className={input} />
      <input name="deadline" type="date" className={input} />
      <select name="status" defaultValue="wishlist" className={input}>
        {STATUSES.map((s) => (
          <option key={s} value={s}>{STATUS_LABELS[s]}</option>
        ))}
      </select>
      <button
        disabled={pending}
        className="rounded-md bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {pending ? "Adding..." : "Add"}
      </button>
      {error && <p className="w-full text-sm text-red-600">{error}</p>}
    </form>
  );
}