import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { connectDB } from "@/lib/db";
import { unauthorized, handleError } from "@/lib/api";
import { Resume, type ResumeLean } from "@/models/Resume";
import { resumeCreateSchema } from "@/lib/validations/resume";
import { DEFAULT_SECTION_ORDER, MAX_RESUMES_PER_USER } from "@/lib/resume-constants";
import { toResumeDTO } from "@/lib/resumes";
import { listResumes } from "@/lib/resume-queries";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();
    return NextResponse.json({ resumes: await listResumes(userId) });
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();

    // Body is optional: an empty POST creates "Untitled resume".
    const data = resumeCreateSchema.parse(await req.json().catch(() => ({})));

    await connectDB();
    const count = await Resume.countDocuments({ userId });
    if (count >= MAX_RESUMES_PER_USER) {
      return NextResponse.json(
        { error: `You can have up to ${MAX_RESUMES_PER_USER} resumes. Delete one first.` },
        { status: 409 }
      );
    }

    const user = await currentUser();
    const doc = await Resume.create({
      userId,
      ...data,
      sectionOrder: DEFAULT_SECTION_ORDER,
      personal: {
        fullName: user?.fullName ?? "",
        email: user?.primaryEmailAddress?.emailAddress ?? "",
      },
    });

    return NextResponse.json({ resume: toResumeDTO(doc.toObject() as ResumeLean) }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}