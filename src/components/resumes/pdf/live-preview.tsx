"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";
import { pdf, type DocumentProps } from "@react-pdf/renderer";
import * as pdfjs from "pdfjs-dist";
import { ResumeDocument } from "@/components/resumes/pdf/resume-document";
import type { ResumeContent } from "@/lib/validations/resume";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

const DEBOUNCE_MS = 600;
// A4 is 595 pt wide → ~1490 px images: sharp on retina screens, scaled down by CSS.
const RENDER_SCALE = 2.5;

type PageImage = { url: string; width: number; height: number };

const revokeAll = (pages: PageImage[]) => pages.forEach((p) => URL.revokeObjectURL(p.url));

async function buildPdf(resume: ResumeContent): Promise<ArrayBuffer> {
  const element = (<ResumeDocument resume={resume} />) as unknown as ReactElement<DocumentProps>;
  const blob = await pdf(element).toBlob();
  return blob.arrayBuffer();
}

/** Renders every page off-screen to a decoded image, so swapping them in can't flash. */
async function rasterize(data: ArrayBuffer): Promise<PageImage[]> {
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(data) });
  const doc = await loadingTask.promise;
  const out: PageImage[] = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale: RENDER_SCALE });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D is not available");
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;

      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't encode page"))), "image/png")
      );
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.src = url;
      await img.decode(); // ready to paint before React swaps it in
      out.push({ url, width: canvas.width, height: canvas.height });
      page.cleanup();
    }
    return out;
  } catch (err) {
    revokeAll(out);
    throw err;
  } finally {
    await loadingTask.destroy();
  }
}

export function LivePdfPreview({ resume }: { resume: ResumeContent }) {
  const key = JSON.stringify(resume);
  const [pages, setPages] = useState<PageImage[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);
  const hasShown = useRef(false);

  // Rebuild after typing pauses (immediately the first time). Stale results are thrown away.
  useEffect(() => {
    const id = ++latest.current;
    const timer = setTimeout(
      async () => {
        setBusy(true);
        try {
          const data = await buildPdf(JSON.parse(key) as ResumeContent);
          if (id !== latest.current) return;
          const images = await rasterize(data);
          if (id !== latest.current) {
            revokeAll(images);
            return;
          }
          hasShown.current = true;
          setPages(images);
          setError(null);
          setBusy(false);
        } catch (err) {
          if (id !== latest.current) return;
          console.error(err);
          setError("Couldn't render the preview. The last working version is shown.");
          setBusy(false);
        }
      },
      hasShown.current ? DEBOUNCE_MS : 0
    );
    return () => clearTimeout(timer);
  }, [key]);

  // Unmounting makes any in-flight render stale.
  useEffect(() => () => void latest.current++, []);

  // Free the previous images; this cleanup runs after the new ones are committed.
  useEffect(() => () => revokeAll(pages), [pages]);

  return (
    <div className="space-y-2">
      <div className="flex h-5 items-center justify-between text-xs text-muted-foreground">
        <span>Live PDF preview: exactly what downloads.</span>
        {busy ? <span className="animate-pulse">Updating…</span> : null}
      </div>
      {error ? <p className="text-xs text-rose-500">{error}</p> : null}

      {pages.length === 0 ? (
        <div className="aspect-[210/297] w-full animate-pulse rounded-md bg-muted" />
      ) : (
        <div className="space-y-4">
          {pages.map((p, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- blob: URLs can't go through next/image
            <img
              key={i}
              src={p.url}
              width={p.width}
              height={p.height}
              alt={`Resume page ${i + 1}`}
              draggable={false}
              className="block h-auto w-full rounded-md bg-white shadow-sm ring-1 ring-black/10"
            />
          ))}
        </div>
      )}
    </div>
  );
}