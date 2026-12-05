import { z } from "zod";

// Either a saved resume version or pasted text, not both
export const matchRequestSchema = z
  .object({
    resumeVersionId: z
      .string()
      .regex(/^[a-f\d]{24}$/i, "Invalid resume id")
      .optional(),
    resumeText: z
      .string()
      .trim()
      .min(100, "Paste your full resume text (at least 100 characters)")
      .max(20000, "Resume text is too long")
      .optional(),
  })
  .refine((d) => Boolean(d.resumeVersionId) !== Boolean(d.resumeText), {
    message: "Choose a resume or paste resume text",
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

export type MatchSource =
  | { kind: "text" }
  | { kind: "resume"; id: string; title: string; status: "current" | "changed" | "deleted" };

export type MatchDTO = MatchResult & {
  id: string;
  model: string | null;
  createdAt: string;
  source: MatchSource;
};