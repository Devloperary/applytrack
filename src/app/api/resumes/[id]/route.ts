import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { unauthorized, notFound, handleError } from "@/lib/api";
import { Resume, type ResumeLean } from "@/models/Resume";
import { Application } from "@/models/Application";
import { resumeUpdateSchema } from "@/lib/validations/resume";
import { normalizeSectionOrder } from "@/lib/resume-constants";
import { toResumeDTO } from "@/lib/resumes";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();
    const { id } = await params;
    if (!isValidObjectId(id)) return notFound();

    await connectDB();
    const doc = await Resume.findOne({ _id: id, userId }).lean<ResumeLean>();
    if (!doc) return notFound();

    return NextResponse.json({ resume: toResumeDTO(doc) });
  } catch (err) {
    return handleError(err);
  }
}

/** Replace the whole resume. Optional baseUpdatedAt → 409 if it was saved elsewhere in between. */
export async function PUT(req: Request, { params }: Ctx) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();
    const { id } = await params;
    if (!isValidObjectId(id)) return notFound();

    // Bad JSON → SyntaxError, bad shape → ZodError; handleError turns both into 400s.
    const { baseUpdatedAt, ...content } = resumeUpdateSchema.parse(await req.json());

    await connectDB();
    const filter = {
      _id: id,
      userId,
      ...(baseUpdatedAt ? { updatedAt: new Date(baseUpdatedAt) } : {}),
    };

    const doc = await Resume.findOneAndUpdate(
      filter,
      { $set: { ...content, sectionOrder: normalizeSectionOrder(content.sectionOrder) } },
      { new: true, runValidators: true }
    ).lean<ResumeLean>();

    if (!doc) {
      const exists = await Resume.exists({ _id: id, userId });
      if (!exists) return notFound();
      return NextResponse.json(
        { error: "This resume was changed somewhere else. Reload to get the latest version." },
        { status: 409 }
      );
    }

    return NextResponse.json({ resume: toResumeDTO(doc) });
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();
    const { id } = await params;
    if (!isValidObjectId(id)) return notFound();

    await connectDB();
    const doc = await Resume.findOneAndDelete({ _id: id, userId }).lean<ResumeLean>();
    if (!doc) return notFound();

    // Unlink instead of leaving dangling references.
    await Promise.all([
      Application.updateMany({ userId, resumeVersionId: doc._id }, { $set: { resumeVersionId: null } }),
      Resume.updateMany({ userId, baseResumeId: doc._id }, { $set: { baseResumeId: null } }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}