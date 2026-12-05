// Client-safe helpers for the resume editor and preview.
import { formatMonth } from "@/lib/resume-constants";
import type { ResumeDTO } from "@/lib/resume-types";
import type {
  ResumeContent,
  EducationItem,
  ExperienceItem,
  ProjectItem,
  SkillGroup,
  AchievementItem,
  CertificationItem,
} from "@/lib/validations/resume";

const uid = () => crypto.randomUUID();

export const newEducation = (): EducationItem => ({
  id: uid(), institution: "", degree: "", field: "", location: "",
  startDate: "", endDate: "", score: "", highlights: [],
});

export const newExperience = (): ExperienceItem => ({
  id: uid(), company: "", role: "", location: "",
  startDate: "", endDate: "", current: false, bullets: [""],
});

export const newProject = (): ProjectItem => ({
  id: uid(), name: "", link: "", tech: [], startDate: "", endDate: "", bullets: [""],
});

export const newSkillGroup = (): SkillGroup => ({ id: uid(), category: "", items: [] });

export const newAchievement = (): AchievementItem => ({ id: uid(), title: "", date: "", description: "" });

export const newCertification = (): CertificationItem => ({
  id: uid(), name: "", issuer: "", date: "", link: "",
});

/** The editable part of a resume, in a fixed key order (used for saving and dirty checks). */
export function contentOf(r: ResumeDTO): ResumeContent {
  return {
    title: r.title,
    targetRole: r.targetRole,
    template: r.template,
    sectionOrder: r.sectionOrder,
    hiddenSections: r.hiddenSections,
    personal: r.personal,
    summary: r.summary,
    education: r.education,
    experience: r.experience,
    projects: r.projects,
    skills: r.skills,
    achievements: r.achievements,
    certifications: r.certifications,
  };
}

export function moveItem<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length || from === to) return arr;
  const next = [...arr];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export const replaceAt = <T,>(arr: T[], i: number, value: T): T[] =>
  arr.map((x, j) => (j === i ? value : x));

export const removeAt = <T,>(arr: T[], i: number): T[] => arr.filter((_, j) => j !== i);

export const withProtocol = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

export const displayUrl = (url: string) =>
  url.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "");

/** "Jun 2024 – Present", "Jun 2024 – May 2025", or a single side. */
export function formatRange(start: string, end: string, current = false): string {
  const s = formatMonth(start);
  const e = current ? "Present" : formatMonth(end);
  if (s && e) return `${s} – ${e}`;
  return s || e;
}