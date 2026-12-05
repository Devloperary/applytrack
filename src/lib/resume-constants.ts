// Client-safe constants and helpers for ResumeForge.

export const RESUME_SECTIONS = [
  "summary",
  "education",
  "experience",
  "projects",
  "skills",
  "achievements",
  "certifications",
] as const;

export type ResumeSection = (typeof RESUME_SECTIONS)[number];

export const RESUME_SECTION_LABELS: Record<ResumeSection, string> = {
  summary: "Summary",
  education: "Education",
  experience: "Experience",
  projects: "Projects",
  skills: "Skills",
  achievements: "Achievements",
  certifications: "Certifications",
};

// Student-friendly default: education and skills near the top.
export const DEFAULT_SECTION_ORDER: ResumeSection[] = [
  "summary",
  "education",
  "skills",
  "experience",
  "projects",
  "achievements",
  "certifications",
];

export const RESUME_TEMPLATES = ["professional", "minimal", "technical", "modern"] as const;

export type ResumeTemplate = (typeof RESUME_TEMPLATES)[number];

export const RESUME_TEMPLATE_LABELS: Record<ResumeTemplate, string> = {
  professional: "Professional",
  minimal: "Minimal",
  technical: "Technical",
  modern: "Modern",
};

export const MAX_RESUMES_PER_USER = 20;

export const RESUME_LIMITS = {
  title: 80,
  short: 120, // names, roles, institutions
  link: 300,
  text: 300, // one bullet / description
  summary: 800,
  tag: 40, // one skill or tech tag
  bullets: 8, // bullets per item
  items: 15, // items per section
  tags: 30, // tags per group
} as const;

/** Keeps valid, unique sections in the given order and appends any missing ones. */
export function normalizeSectionOrder(order: readonly string[] | undefined | null): ResumeSection[] {
  const known = RESUME_SECTIONS as readonly string[];
  const unique = [...new Set((order ?? []).filter((s): s is ResumeSection => known.includes(s)))];
  return [...unique, ...DEFAULT_SECTION_ORDER.filter((s) => !unique.includes(s))];
}

/** "2025-06" → "Jun 2025"; "" → "". Pure string logic, so it is safe on both server and client. */
export function formatMonth(value: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(value);
  if (!m) return "";
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${names[Number(m[2]) - 1]} ${m[1]}`;
}