"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function TestDigestButton() {
  const [pending, setPending] = useState(false);

  async function send() {
    setPending(true);
    const res = await fetch("/api/digest/test", { method: "POST" });
    setPending(false);
    const body = await res.json().catch(() => ({}));

    if (!res.ok) return toast.error("Couldn't send the digest. Check the terminal for details.");
    if (body.users === 0) return toast.info("Nothing due today. Add a reminder dated today to test.");
    if (body.sent > 0) toast.success("Digest sent! Check your inbox.");
    else toast.error("Sending failed. Check the terminal for details.");
  }

  return (
    <Button variant="outline" onClick={send} disabled={pending}>
      <Mail className="size-4" />
      {pending ? "Sending…" : "Send test digest"}
    </Button>
  );
}