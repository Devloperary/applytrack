import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { Application } from "@/models/Application";
import { Match } from "@/models/Match";
import { runJobMatch, MATCH_MODEL } from "@/lib/ai";
import { checkMatchLimit } from "@/lib/rate-limit";
import { matchRequestSchema, type MatchDTO } from "@/lib/validations/match";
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
  createdAt: Date;
};

const toDTO = (m: MatchLean): MatchDTO => ({
  id: String(m._id),
  score: m.score,
  summary: m.summary,
  matchedSkills: m.matchedSkills,
  missingKeywords: m.missingKeywords,
  bulletSuggestions: m.bulletSuggestions.map((b) => ({ original: b.original, improved: b.improved })),
  model: m.model ?? null,
  createdAt: new Date(m.createdAt).toISOString(),
});

// Latest match for this application + the user's last resume text (to prefill)
export async function GET(_req: Request, { params }: Ctx) {
  const { userId } = await auth();
  if (!userId) return unauthorized();
  const { id } = await params;
  if (!isValidObjectId(id)) return notFound();

  try {
    await connectDB();
    const [latest, lastAny] = await Promise.all([
      Match.findOne({ userId, applicationId: id }).sort({ createdAt: -1 }).lean<MatchLean>(),
      Match.findOne({ userId }).sort({ createdAt: -1 }).select("resumeText").lean<{ resumeText: string }>(),
    ]);
    return NextResponse.json({ match: latest ? toDTO(latest) : null, lastResumeText: lastAny?.resumeText ?? "" });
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
    const { resumeText } = matchRequestSchema.parse(await req.json());
    await connectDB();

    const app = await Application.findOne({ _id: id, userId })
      .select("company role description")
      .lean<{ company: string; role: string; description?: string }>();
    if (!app) return notFound();
    if (!app.description?.trim()) {
      return NextResponse.json({ error: "Add a job description to this application first." }, { status: 400 });
    }

    const limit = await checkMatchLimit(userId);
    if (!limit.ok) {
      return NextResponse.json({ error: "Daily match limit reached. Try again tomorrow." }, { status: 429 });
    }

    const result = await runJobMatch({
      resumeText,
      jobDescription: app.description,
      company: app.company,
      role: app.role,
    });

    const saved = await Match.create({ userId, applicationId: id, resumeText, model: MATCH_MODEL, ...result });
    return NextResponse.json({ match: toDTO(saved.toObject() as MatchLean) }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}