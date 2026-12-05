import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Application } from "@/models/Application";
import { Match } from "@/models/Match";
import { Resume } from "@/models/Resume";
import { runJobMatch, MATCH_MODEL } from "@/lib/ai";
import { checkMatchLimit } from "@/lib/rate-limit";
import { getResume } from "@/lib/resume-queries";
import { resumeToText } from "@/lib/resume-text";
import { matchRequestSchema, type MatchDTO, type MatchSource } from "@/lib/validations/match";
import { unauthorized, notFound, handleError } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

type MatchLean = {
  _id: Types.ObjectId;
  score: number;
  summary: string;
  matchedSkills: string[];
  missingKeywords: string[];
  bulletSuggestions: { original: string; improved: string }[];
  model?: string | null;
  resumeVersionId?: Types.ObjectId | null;
  resumeTitle?: string;
  resumeUpdatedAt?: Date | null;
  createdAt: Date;
};

const toDTO = (m: MatchLean, source: MatchSource): MatchDTO => ({
  id: String(m._id),
  score: m.score,
  summary: m.summary,
  matchedSkills: m.matchedSkills,
  missingKeywords: m.missingKeywords,
  bulletSuggestions: m.bulletSuggestions.map((b) => ({ original: b.original, improved: b.improved })),
  model: m.model ?? null,
  createdAt: new Date(m.createdAt).toISOString(),
  source,
});

/** Was the match made from a resume, and has that resume changed or been deleted since? */
async function sourceOf(m: MatchLean, userId: string): Promise<MatchSource> {
  if (!m.resumeVersionId) return { kind: "text" };
  const current = await Resume.findOne({ _id: m.resumeVersionId, userId })
    .select("updatedAt")
    .lean<{ updatedAt: Date }>();
  const status: "current" | "changed" | "deleted" = !current
    ? "deleted"
    : m.resumeUpdatedAt && new Date(current.updatedAt).getTime() > new Date(m.resumeUpdatedAt).getTime()
      ? "changed"
      : "current";
  return { kind: "resume", id: String(m.resumeVersionId), title: m.resumeTitle || "Untitled resume", status };
}

// Latest match for this application + the user's last pasted resume text (to prefill paste mode)
export async function GET(_req: Request, { params }: Ctx) {
  const { userId } = await auth();
  if (!userId) return unauthorized();
  const { id } = await params;
  if (!isValidObjectId(id)) return notFound();

  try {
    await connectDB();
    const [latest, lastPasted] = await Promise.all([
      Match.findOne({ userId, applicationId: id }).sort({ createdAt: -1 }).lean<MatchLean>(),
      Match.findOne({ userId, resumeVersionId: null })
        .sort({ createdAt: -1 })
        .select("resumeText")
        .lean<{ resumeText: string }>(),
    ]);
    const match = latest ? toDTO(latest, await sourceOf(latest, userId)) : null;
    return NextResponse.json({ match, lastResumeText: lastPasted?.resumeText ?? "" });
  } catch (err) {
    return handleError(err);
  }
}

// Run a new match
export async function POST(req: Request, { params }: Ctx) {
  const { userId } = await auth();
  if (!userId) return unauthorized();
  const { id } = await params;
  if (!isValidObjectId(id)) return notFound();

  try {
    const body = matchRequestSchema.parse(await req.json());
    await connectDB();

    const app = await Application.findOne({ _id: id, userId })
      .select("company role description")
      .lean<{ company: string; role: string; description?: string }>();
    if (!app) return notFound();
    if (!app.description?.trim()) {
      return NextResponse.json({ error: "Add a job description to this application first." }, { status: 400 });
    }

    // Resolve the resume text (saved version or pasted) before touching the rate limit
    let resumeText = body.resumeText ?? "";
    const resume = body.resumeVersionId ? await getResume(userId, body.resumeVersionId) : null;
    if (body.resumeVersionId) {
      if (!resume) return NextResponse.json({ error: "That resume no longer exists." }, { status: 404 });
      resumeText = resumeToText(resume);
      if (resumeText.length < 100) {
        return NextResponse.json(
          { error: "This resume is almost empty. Add more content in Resumes first." },
          { status: 400 }
        );
      }
    }

    const limit = await checkMatchLimit(userId);
    if (!limit.ok) {
      const retryAfterSec = limit.retryAfterSec ?? 3600;
      const hours = Math.max(1, Math.ceil(retryAfterSec / 3600));
      return NextResponse.json(
        { error: `Daily match limit reached. Try again in about ${hours} h.` },
        { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
      );
    }

    const result = await runJobMatch({
      resumeText,
      jobDescription: app.description,
      company: app.company,
      role: app.role,
    });

    const saved = await Match.create({
      userId,
      applicationId: id,
      resumeText,
      resumeVersionId: resume ? resume.id : null,
      resumeTitle: resume ? resume.title : "",
      resumeUpdatedAt: resume ? new Date(resume.updatedAt) : null,
      model: MATCH_MODEL,
      ...result,
    });

    const source: MatchSource = resume
      ? { kind: "resume", id: resume.id, title: resume.title || "Untitled resume", status: "current" }
      : { kind: "text" };
    return NextResponse.json({ match: toDTO(saved.toObject() as unknown as MatchLean, source) }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}