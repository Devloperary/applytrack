// Client-safe helpers shared by the PDF document (browser preview and server download).
import type { ResumeSection } from "@/lib/resume-constants";
import { displayUrl, withProtocol } from "@/lib/resume-defaults";
import type { ResumeContent } from "@/lib/validations/resume";

/** Keep items that have at least one non-empty text field. */
export function filled<T extends object>(items: T[]): T[] {
  return items.filter((item) =>
    Object.entries(item).some(([k, v]) =>
      k === "id" || k === "current"
        ? false
        : Array.isArray(v)
          ? v.some((x) => String(x).trim())
          : typeof v === "string" && v.trim() !== ""
    )
  );
}

export const cleanLines = (lines: string[]) => lines.map((l) => l.trim()).filter(Boolean);

export const joinParts = (sep: string, ...parts: string[]) => parts.filter(Boolean).join(sep);

export function hasContent(r: ResumeContent, s: ResumeSection): boolean {
  if (s === "summary") return r.summary.trim() !== "";
  return filled(r[s] as object[]).length > 0;
}

/** Sections in the user's order, minus hidden and empty ones. */
export function visibleSections(r: ResumeContent): ResumeSection[] {
  return r.sectionOrder.filter((s) => !r.hiddenSections.includes(s) && hasContent(r, s));
}

export type Contact = { label: string; href?: string };

export function contactsOf(p: ResumeContent["personal"]): Contact[] {
  const out: Contact[] = [];
  if (p.email) out.push({ label: p.email, href: `mailto:${p.email}` });
  if (p.phone) out.push({ label: p.phone });
  if (p.location) out.push({ label: p.location });
  for (const url of [p.linkedin, p.github, p.website]) {
    if (url) out.push({ label: displayUrl(url), href: withProtocol(url) });
  }
  return out;
}

export function pdfFileName(r: Pick<ResumeContent, "title" | "personal">): string {
  const slug = (s: string) =>
    s
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  const base = [r.personal.fullName, r.title].map(slug).filter(Boolean).join("_");
  return `${base || "resume"}.pdf`;
}