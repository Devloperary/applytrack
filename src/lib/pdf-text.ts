// Client only: uses pdf.js in the browser.

export type PdfText = { text: string; numPages: number };

export async function extractPdfText(
  data: ArrayBuffer | Uint8Array,
  maxPages = 5,
): Promise<PdfText> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }

  const loadingTask = pdfjs.getDocument({
    data: data instanceof Uint8Array ? data : new Uint8Array(data),
  });

  try {
    const doc = await loadingTask.promise;
    const pages: string[] = [];
    for (let p = 1; p <= Math.min(doc.numPages, maxPages); p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      const lines: string[] = [];
      let line = "";
      for (const item of content.items as Array<{ str?: unknown; hasEOL?: boolean }>) {
        if (typeof item.str !== "string") continue;
        line += item.str;
        if (item.hasEOL) {
          lines.push(line);
          line = "";
        }
      }
      if (line) lines.push(line);
      pages.push(lines.join("\n"));
    }
    return { text: pages.join("\n\n"), numPages: doc.numPages };
  } finally {
    try {
      void loadingTask.destroy();
    } catch {
      /* ignore */
    }
  }
}