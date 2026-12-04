import { z } from "zod";
import { STATUSES } from "@/lib/constants";

const text = (max: number) => z.string().trim().max(max).optional();

export const createApplicationSchema = z.object({
  company: z.string().trim().min(1, "Company is required").max(120),
  role: z.string().trim().min(1, "Role is required").max(120),
  jobUrl: z.url().optional().or(z.literal("")),
  description: text(20000),
  location: text(120),
  compensation: text(60),
  source: text(60),
  deadline: z.null().or(z.coerce.date()).optional(),
  status: z.enum(STATUSES).default("wishlist"),
  referral: z.object({ name: text(100), contact: text(200) }).optional(),
  recruiter: z
    .object({ name: text(100), email: z.email().optional().or(z.literal("")), linkedin: text(300) })
    .optional(),
  notes: text(5000),
});

// Status is changed only through /move, so every change is recorded in the timeline
export const updateApplicationSchema = createApplicationSchema.omit({ status: true }).partial();

export const moveApplicationSchema = z.object({
  status: z.enum(STATUSES),
  order: z.number().int().min(0),
});