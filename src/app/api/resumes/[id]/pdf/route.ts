import { createElement, type ReactElement } from "react";
import { auth } from "@clerk/nextjs/server";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import { getResume } from "@/lib/resume-queries";
import { pdfFileName } from "@/lib/resume-render";
import { handleError, notFound, unauthorized } from "@/lib/api";
import { ResumeDocument } from "@/components/resumes/pdf/resume-document";

// GET /api/resumes/:id/pdf          → download (attachment)
// GET /api/resumes/:id/pdf?inline=1 → open in the browser tab
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();

    const { id } = await params;
    const resume = await getResume(userId, id); // ownership + invalid id → null
    if (!resume) return notFound();

    // createElement keeps this file .ts; the cast is the known React PDF typing gap.
    const element = createElement(ResumeDocument, { resume }) as unknown as ReactElement<DocumentProps>;
    const buffer = await renderToBuffer(element);

    const inline = new URL(req.url).searchParams.get("inline") === "1";
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${pdfFileName(resume)}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    return handleError(err);
  }
}