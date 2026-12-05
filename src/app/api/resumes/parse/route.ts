import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { handleError, unauthorized } from "@/lib/api";
import { connectDB } from "@/lib/db";
import {
  PARSE_TEXT_MAX,
  PARSE_TEXT_MIN,
  checkParseLimit,
  runResumeParse,
  toResumeContent,
} from "@/lib/resume-parse";
import { resumeContentSchema } from "@/lib/validations/resume";
import { Resume } from "@/models/Resume";

const MAX_RESUMES = 20;

const bodySchema = z.object({
  text: z.string().max(PARSE_TEXT_MAX * 2),
  fileName: z.string().max(200).optional(),
});

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();

    let json: unknown;
    try {
      json = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const body = bodySchema.safeParse(json);
    if (!body.success) {
      return NextResponse.json(
        { error: "Validation failed", issues: body.error.issues },
        { status: 400 },
      );
    }

    const text = body.data.text
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .slice(0, PARSE_TEXT_MAX);

    if (text.length < PARSE_TEXT_MIN) {
      return NextResponse.json(
        { error: "This PDF has almost no selectable text. Scanned resumes aren't supported yet." },
        { status: 400 },
      );
    }

    await connectDB();

    const count = await Resume.countDocuments({ userId });
    if (count >= MAX_RESUMES) {
      return NextResponse.json(
        { error: `You can have up to ${MAX_RESUMES} resumes. Delete one first.` },
        { status: 409 },
      );
    }

    // Rate limit last, right before the AI call.
    const limit = await checkParseLimit(userId);
    if (!limit.ok) {
      const hours = Math.max(1, Math.ceil(limit.retryAfterSec / 3600));
      return NextResponse.json(
        { error: `Daily import limit reached. Try again in about ${hours} h.` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
      );
    }

    const ai = await runResumeParse(text);
    if (!ai) {
      return NextResponse.json(
        { error: "Couldn't read this resume. Try again, or create it manually." },
        { status: 502 },
      );
    }

    const baseName = (body.data.fileName ?? "").replace(/\.pdf$/i, "").trim();
    const content = toResumeContent(ai, `${baseName || "Resume"} (imported)`);

    const parsed = resumeContentSchema.safeParse(content);
    if (!parsed.success) {
      console.error("[resume-parse] content failed validation", parsed.error.issues);
      return NextResponse.json(
        { error: "Couldn't read this resume. Try again, or create it manually." },
        { status: 502 },
      );
    }

    const doc = await Resume.create({ ...content, ...parsed.data, userId, baseResumeId: null });
    return NextResponse.json({ id: String(doc._id) }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}