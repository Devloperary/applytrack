import { z } from "zod";

export const matchRequestSchema = z.object({
  resumeText: z
    .string()
    .trim()
    .min(100, "Paste your full resume text (at least 100 characters)")
    .max(20000, "Resume text is too long"),
});

const list = (max: number) =>
  z.array(z.string()).transform((a) => a.map((s) => s.trim()).filter(Boolean).slice(0, max));

// Validates what the AI returns; anything off-format is rejected
export const matchResultSchema = z.object({
  score: z.number().min(0).max(100).transform(Math.round),
  summary: z.string().trim(),
  matchedSkills: list(15),
  missingKeywords: list(15),
  bulletSuggestions: z
    .array(z.object({ original: z.string().trim(), improved: z.string().trim() }))
    .transform((a) => a.filter((b) => b.original && b.improved).slice(0, 5)),
});

export type MatchResult = z.infer<typeof matchResultSchema>;
export type MatchDTO = MatchResult & { id: string; model: string | null; createdAt: string };