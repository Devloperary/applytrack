import { z } from "zod";
import { REMINDER_TYPES } from "@/lib/constants";

export const createReminderSchema = z.object({
  applicationId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid application"),
  type: z.enum(REMINDER_TYPES).default("custom"),
  title: z.string().trim().min(1, "Title is required").max(140),
  dueAt: z.coerce.date(),
});

export const updateReminderSchema = z.object({ done: z.boolean() });