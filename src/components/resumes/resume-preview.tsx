"use client";

import dynamic from "next/dynamic";

// PDF generation and pdf.js only work in the browser, and are heavy: load them only on the editor.
export const ResumePreview = dynamic(
  () => import("@/components/resumes/pdf/live-preview").then((m) => m.LivePdfPreview),
  {
    ssr: false,
    loading: () => <div className="aspect-[210/297] w-full animate-pulse rounded-md bg-muted" />,
  }
);