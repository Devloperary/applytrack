"use client";

import { FileUp, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { extractPdfText } from "@/lib/pdf-text";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PAGES = 5;

type Phase = "idle" | "reading" | "parsing";

export function ImportResumeButton() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");

  async function handleFile(file: File) {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Choose a PDF file");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("PDF is larger than 5 MB");
      return;
    }

    try {
      setPhase("reading");
      let text: string;
      try {
        ({ text } = await extractPdfText(await file.arrayBuffer(), MAX_PAGES));
      } catch (err) {
        console.error("[import] pdf.js failed", err);
        const e = err as { name?: string; message?: string };
        toast.error(
          e?.name === "PasswordException"
            ? "Password-protected PDFs aren't supported"
            : `Couldn't open this PDF: ${e?.message ?? String(err)}`,
          { duration: 10000 },
        );
        return;
      }

      if (text.replace(/\s/g, "").length < 150) {
        toast.error("This PDF has almost no selectable text. Scanned resumes aren't supported yet.");
        return;
      }

      setPhase("parsing");
      const res = await fetch("/api/resumes/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, fileName: file.name }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(body.error ?? `Import failed (${res.status})`);
        return;
      }

      toast.success("Resume imported. Review it, then save.");
      router.push(`/resumes/${body.id}`);
    } catch (err) {
      console.error("[import] failed", err);
      toast.error("Import failed. Check your connection.");
    } finally {
      setPhase("idle");
    }
  }

  const busy = phase !== "idle";

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void handleFile(file);
        }}
      />
      <Button variant="outline" disabled={busy} onClick={() => inputRef.current?.click()}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <FileUp className="size-4" />}
        {phase === "reading" ? "Reading PDF…" : phase === "parsing" ? "Extracting…" : "Import PDF"}
      </Button>
    </>
  );
}