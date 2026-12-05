import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isValidObjectId, type Types } from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Application } from "@/models/Application";
import { Resume } from "@/models/Resume";
import { unauthorized, notFound, handleError } from "@/lib/api";
import type { ApplicationResumeDTO, ResumeOptionDTO } from "@/lib/resume-types";

type Ctx = { params: Promise<{ id: string }> };

const setResumeSchema = z.object({
  resumeVersionId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Invalid resume id")
    .nullable(),
});

type OptionRow = { _id: Types.ObjectId; title: string; targetRole?: string; updatedAt: Date };

async function listOptions(userId: string): Promise<ResumeOptionDTO[]> {
  const rows = await Resume.find({ userId })
    .select("title targetRole updatedAt")
    .sort({ updatedAt: -1 })
    .lean<OptionRow[]>();
  return rows.map((r) => ({
    id: String(r._id),
    title: r.title,
    targetRole: r.targetRole ?? "",
    updatedAt: new Date(r.updatedAt).toISOString(),
  }));
}

// Linked resume + the user's resumes (for the pickers)
export async function GET(_req: Request, { params }: Ctx) {
  const { userId } = await auth();
  if (!userId) return unauthorized();
  const { id } = await params;
  if (!isValidObjectId(id)) return notFound();

  try {
    await connectDB();
    const [app, resumes] = await Promise.all([
      Application.findOne({ _id: id, userId })
        .select("resumeVersionId")
        .lean<{ resumeVersionId?: Types.ObjectId | null }>(),
      listOptions(userId),
    ]);
    if (!app) return notFound();

    const linked = app.resumeVersionId ? String(app.resumeVersionId) : null;
    const body: ApplicationResumeDTO = {
      // Ignore a link to a resume that no longer exists
      resumeVersionId: linked && resumes.some((r) => r.id === linked) ? linked : null,
      resumes,
    };
    return NextResponse.json(body);
  } catch (err) {
    return handleError(err);
  }
}

// Link (or unlink with null) the resume used for this application
export async function PUT(req: Request, { params }: Ctx) {
  const { userId } = await auth();
  if (!userId) return unauthorized();
  const { id } = await params;
  if (!isValidObjectId(id)) return notFound();

  try {
    const { resumeVersionId } = setResumeSchema.parse(await req.json());
    await connectDB();

    const app = await Application.findOne({ _id: id, userId })
      .select("resumeVersionId")
      .lean<{ resumeVersionId?: Types.ObjectId | null }>();
    if (!app) return notFound();

    const current = app.resumeVersionId ? String(app.resumeVersionId) : null;
    if (current === resumeVersionId) return NextResponse.json({ resumeVersionId });

    let note = "Resume unlinked";
    if (resumeVersionId) {
      const resume = await Resume.findOne({ _id: resumeVersionId, userId }).select("title").lean<{ title: string }>();
      if (!resume) return NextResponse.json({ error: "Resume not found" }, { status: 404 });
      note = `Resume set to "${resume.title || "Untitled resume"}"`;
    }

    await Application.updateOne(
      { _id: id, userId },
      {
        $set: { resumeVersionId },
        $push: { timeline: { type: "note", note, at: new Date() } },
      }
    );
    return NextResponse.json({ resumeVersionId });
  } catch (err) {
    return handleError(err);
  }
}