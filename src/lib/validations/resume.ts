import { z } from "zod";
import {
  RESUME_SECTIONS,
  RESUME_TEMPLATES,
  RESUME_LIMITS as L,
} from "@/lib/resume-constants";

const str = (max: number) => z.string().trim().max(max);
const optStr = (max: number) => str(max).default("");

const itemId = z.string().min(1).max(64);

const month = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-(0[1-9]|1[0-2])$/.test(v), "Use YYYY-MM")
  .default("");

const email = z
  .string()
  .trim()
  .max(254)
  .refine((v) => v === "" || z.email().safeParse(v).success, "Invalid email")
  .default("");

// Links are kept loose on purpose: people type "github.com/me" without https.
// The preview adds https:// when it renders them.
const link = optStr(L.link);

const bullets = z.array(str(L.text)).max(L.bullets).default([]);
const tags = z.array(str(L.tag)).max(L.tags).default([]);

const uniqueSections = (arr: string[]) => new Set(arr).size === arr.length;

export const personalSchema = z.object({
  fullName: optStr(L.short),
  headline: optStr(L.short),
  email,
  phone: optStr(30),
  location: optStr(L.short),
  website: link,
  linkedin: link,
  github: link,
});

export const educationItemSchema = z.object({
  id: itemId,
  institution: optStr(L.short),
  degree: optStr(L.short),
  field: optStr(L.short),
  location: optStr(L.short),
  startDate: month,
  endDate: month,
  score: optStr(40), // "CGPA 8.4" / "92%"
  highlights: bullets,
});

export const experienceItemSchema = z.object({
  id: itemId,
  company: optStr(L.short),
  role: optStr(L.short),
  location: optStr(L.short),
  startDate: month,
  endDate: month,
  current: z.boolean().default(false),
  bullets,
});

export const projectItemSchema = z.object({
  id: itemId,
  name: optStr(L.short),
  link,
  tech: tags,
  startDate: month,
  endDate: month,
  bullets,
});

export const skillGroupSchema = z.object({
  id: itemId,
  category: optStr(60), // "Languages", "Frameworks"…
  items: tags,
});

export const achievementItemSchema = z.object({
  id: itemId,
  title: optStr(L.short),
  date: month,
  description: optStr(L.text),
});

export const certificationItemSchema = z.object({
  id: itemId,
  name: optStr(L.short),
  issuer: optStr(L.short),
  date: month,
  link,
});

/** Everything the editor owns. PUT replaces all of it. */
export const resumeContentSchema = z.object({
  title: str(L.title).min(1, "Title is required"),
  targetRole: optStr(L.short),
  template: z.enum(RESUME_TEMPLATES),
  sectionOrder: z
    .array(z.enum(RESUME_SECTIONS))
    .max(RESUME_SECTIONS.length)
    .refine(uniqueSections, "Duplicate sections"),
  hiddenSections: z
    .array(z.enum(RESUME_SECTIONS))
    .max(RESUME_SECTIONS.length)
    .refine(uniqueSections, "Duplicate sections")
    .default([]),
  personal: personalSchema,
  summary: optStr(L.summary),
  education: z.array(educationItemSchema).max(L.items).default([]),
  experience: z.array(experienceItemSchema).max(L.items).default([]),
  projects: z.array(projectItemSchema).max(L.items).default([]),
  skills: z.array(skillGroupSchema).max(L.items).default([]),
  achievements: z.array(achievementItemSchema).max(L.items).default([]),
  certifications: z.array(certificationItemSchema).max(L.items).default([]),
});

/** PUT body: full content + the updatedAt the editor loaded (conflict check). */
export const resumeUpdateSchema = resumeContentSchema.extend({
  baseUpdatedAt: z.iso.datetime().optional(),
});

/** POST body: everything optional; personal info is prefilled from Clerk. */
export const resumeCreateSchema = z.object({
  title: str(L.title).min(1).default("Untitled resume"),
  targetRole: optStr(L.short),
  template: z.enum(RESUME_TEMPLATES).default("professional"),
});

export type ResumeContent = z.infer<typeof resumeContentSchema>;
export type ResumePersonal = z.infer<typeof personalSchema>;
export type EducationItem = z.infer<typeof educationItemSchema>;
export type ExperienceItem = z.infer<typeof experienceItemSchema>;
export type ProjectItem = z.infer<typeof projectItemSchema>;
export type SkillGroup = z.infer<typeof skillGroupSchema>;
export type AchievementItem = z.infer<typeof achievementItemSchema>;
export type CertificationItem = z.infer<typeof certificationItemSchema>;