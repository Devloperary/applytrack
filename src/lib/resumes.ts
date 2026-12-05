// Server-only: import from route handlers / server components, never from client components.
import type { ResumeLean } from "@/models/Resume";
import type { ResumeContent } from "@/lib/validations/resume";
import type { ResumeDTO } from "@/lib/resume-types";
import {
  RESUME_SECTIONS,
  RESUME_TEMPLATES,
  normalizeSectionOrder,
  type ResumeSection,
  type ResumeTemplate,
} from "@/lib/resume-constants";

const s = (v: unknown): string => (typeof v === "string" ? v : "");
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
const items = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

type Ed = ResumeContent["education"][number];
type Ex = ResumeContent["experience"][number];
type Pr = ResumeContent["projects"][number];
type Sk = ResumeContent["skills"][number];
type Ac = ResumeContent["achievements"][number];
type Ce = ResumeContent["certifications"][number];

/** Lean Mongo doc → plain content (no ids/timestamps). Fills gaps in older docs. */
export function toContent(doc: ResumeLean): ResumeContent {
  const p = (doc.personal ?? {}) as Record<string, unknown>;
  const template = (RESUME_TEMPLATES as readonly string[]).includes(s(doc.template))
    ? (doc.template as ResumeTemplate)
    : "professional";
  const known = RESUME_SECTIONS as readonly string[];

  return {
    title: s(doc.title) || "Untitled resume",
    targetRole: s(doc.targetRole),
    template,
    sectionOrder: normalizeSectionOrder(strings(doc.sectionOrder)),
    hiddenSections: strings(doc.hiddenSections).filter((x): x is ResumeSection => known.includes(x)),
    personal: {
      fullName: s(p.fullName),
      headline: s(p.headline),
      email: s(p.email),
      phone: s(p.phone),
      location: s(p.location),
      website: s(p.website),
      linkedin: s(p.linkedin),
      github: s(p.github),
    },
    summary: s(doc.summary),
    education: items<Ed>(doc.education).map((e) => ({
      id: s(e.id),
      institution: s(e.institution),
      degree: s(e.degree),
      field: s(e.field),
      location: s(e.location),
      startDate: s(e.startDate),
      endDate: s(e.endDate),
      score: s(e.score),
      highlights: strings(e.highlights),
    })),
    experience: items<Ex>(doc.experience).map((e) => ({
      id: s(e.id),
      company: s(e.company),
      role: s(e.role),
      location: s(e.location),
      startDate: s(e.startDate),
      endDate: s(e.endDate),
      current: Boolean(e.current),
      bullets: strings(e.bullets),
    })),
    projects: items<Pr>(doc.projects).map((e) => ({
      id: s(e.id),
      name: s(e.name),
      link: s(e.link),
      tech: strings(e.tech),
      startDate: s(e.startDate),
      endDate: s(e.endDate),
      bullets: strings(e.bullets),
    })),
    skills: items<Sk>(doc.skills).map((e) => ({
      id: s(e.id),
      category: s(e.category),
      items: strings(e.items),
    })),
    achievements: items<Ac>(doc.achievements).map((e) => ({
      id: s(e.id),
      title: s(e.title),
      date: s(e.date),
      description: s(e.description),
    })),
    certifications: items<Ce>(doc.certifications).map((e) => ({
      id: s(e.id),
      name: s(e.name),
      issuer: s(e.issuer),
      date: s(e.date),
      link: s(e.link),
    })),
  };
}

export function toResumeDTO(doc: ResumeLean): ResumeDTO {
  return {
    ...toContent(doc),
    id: String(doc._id),
    baseResumeId: doc.baseResumeId ? String(doc.baseResumeId) : null,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}