import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { unauthorized, notFound, handleError } from "@/lib/api";
import { Resume, type ResumeLean } from "@/models/Resume";
import { MAX_RESUMES_PER_USER, RESUME_LIMITS } from "@/lib/resume-constants";
import { toContent, toResumeDTO } from "@/lib/resumes";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Ctx) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();
    const { id } = await params;
    if (!isValidObjectId(id)) return notFound();

    await connectDB();
    const source = await Resume.findOne({ _id: id, userId }).lean<ResumeLean>();
    if (!source) return notFound();

    const count = await Resume.countDocuments({ userId });
    if (count >= MAX_RESUMES_PER_USER) {
      return NextResponse.json(
        { error: `You can have up to ${MAX_RESUMES_PER_USER} resumes. Delete one first.` },
        { status: 409 }
      );
    }

    const content = toContent(source);
    const doc = await Resume.create({
      userId,
      ...content,
      title: `${content.title} (copy)`.slice(0, RESUME_LIMITS.title),
      baseResumeId: source._id,
    });

    return NextResponse.json({ resume: toResumeDTO(doc.toObject() as ResumeLean) }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}