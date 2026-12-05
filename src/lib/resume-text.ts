// Plain-text version of a resume for AI matching. Same section order, hidden sections
// and empty-item rules as the PDF, so the AI sees what a recruiter would.
import { RESUME_SECTION_LABELS, formatMonth } from "@/lib/resume-constants";
import { formatRange } from "@/lib/resume-defaults";
import { cleanLines, contactsOf, filled, joinParts, visibleSections } from "@/lib/resume-render";
import type { ResumeContent } from "@/lib/validations/resume";

const MAX_CHARS = 20000; // same cap as pasted resume text

const when = (s: string) => (s ? ` (${s})` : "");
const bulletLines = (lines: string[]) => cleanLines(lines).map((l) => `- ${l}`);

export function resumeToText(r: ResumeContent): string {
  const out: string[] = [];
  const p = r.personal;

  if (p.fullName.trim()) out.push(p.fullName.trim());
  if (p.headline.trim()) out.push(p.headline.trim());
  const contacts = contactsOf(p).map((c) => c.label);
  if (contacts.length > 0) out.push(contacts.join(" | "));

  for (const s of visibleSections(r)) {
    out.push("", RESUME_SECTION_LABELS[s].toUpperCase());

    switch (s) {
      case "summary":
        out.push(r.summary.trim());
        break;

      case "education":
        for (const e of filled(r.education)) {
          out.push(
            joinParts(" — ", e.institution, joinParts(", ", e.degree, e.field)) + when(formatRange(e.startDate, e.endDate))
          );
          const meta = joinParts(" | ", e.score, e.location);
          if (meta) out.push(meta);
          out.push(...bulletLines(e.highlights));
        }
        break;

      case "experience":
        for (const e of filled(r.experience)) {
          out.push(joinParts(", ", e.role, e.company) + when(formatRange(e.startDate, e.endDate, e.current)));
          if (e.location) out.push(e.location);
          out.push(...bulletLines(e.bullets));
        }
        break;

      case "projects":
        for (const pr of filled(r.projects)) {
          out.push(pr.name + when(formatRange(pr.startDate, pr.endDate)));
          if (pr.tech.length > 0) out.push(`Tech: ${pr.tech.join(", ")}`);
          if (pr.link) out.push(pr.link);
          out.push(...bulletLines(pr.bullets));
        }
        break;

      case "skills":
        for (const g of filled(r.skills)) {
          out.push(g.category ? `${g.category}: ${g.items.join(", ")}` : g.items.join(", "));
        }
        break;

      case "achievements":
        for (const a of filled(r.achievements)) {
          const desc = a.description.trim();
          out.push(a.title + when(formatMonth(a.date)) + (desc ? `: ${desc}` : ""));
        }
        break;

      case "certifications":
        for (const c of filled(r.certifications)) {
          out.push(joinParts(", ", c.name, c.issuer) + when(formatMonth(c.date)) + (c.link ? ` — ${c.link}` : ""));
        }
        break;
    }
  }

  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_CHARS);
}