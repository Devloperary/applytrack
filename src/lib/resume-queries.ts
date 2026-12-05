// Server-only: used by server components and route handlers.
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { Resume, type ResumeLean } from "@/models/Resume";
import { Application } from "@/models/Application";
import { toResumeDTO } from "@/lib/resumes";
import type { ResumeTemplate } from "@/lib/resume-constants";
import type { ResumeDTO, ResumeListItemDTO } from "@/lib/resume-types";

type ListRow = Pick<ResumeLean, "_id" | "title" | "targetRole" | "template" | "personal" | "updatedAt">;

export async function listResumes(userId: string): Promise<ResumeListItemDTO[]> {
  await connectDB();

  const docs = await Resume.find({ userId })
    .select("title targetRole template personal.fullName updatedAt")
    .sort({ updatedAt: -1 })
    .lean<ListRow[]>();

  const counts = await Application.aggregate<{ _id: unknown; n: number }>([
    { $match: { userId, resumeVersionId: { $in: docs.map((d) => d._id) } } },
    { $group: { _id: "$resumeVersionId", n: { $sum: 1 } } },
  ]);
  const countById = new Map(counts.map((c) => [String(c._id), c.n]));

  return docs.map((d) => ({
    id: String(d._id),
    title: d.title,
    targetRole: d.targetRole ?? "",
    template: (d.template ?? "professional") as ResumeTemplate,
    fullName: d.personal?.fullName ?? "",
    updatedAt: new Date(d.updatedAt).toISOString(),
    linkedApplications: countById.get(String(d._id)) ?? 0,
  }));
}

export async function getResume(userId: string, id: string): Promise<ResumeDTO | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const doc = await Resume.findOne({ _id: id, userId }).lean<ResumeLean>();
  return doc ? toResumeDTO(doc) : null;
}