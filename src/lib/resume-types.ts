// Client-safe DTOs for ResumeForge.
import type { ResumeContent } from "@/lib/validations/resume";
import type { ResumeTemplate } from "@/lib/resume-constants";

export type ResumeDTO = ResumeContent & {
  id: string;
  baseResumeId: string | null;
  createdAt: string; // ISO
  updatedAt: string; // ISO; send back as baseUpdatedAt on PUT
};

export type ResumeListItemDTO = {
  id: string;
  title: string;
  targetRole: string;
  template: ResumeTemplate;
  fullName: string;
  updatedAt: string;
  linkedApplications: number;
};

/** A resume in a picker (application panel, job match). */
export type ResumeOptionDTO = {
  id: string;
  title: string;
  targetRole: string;
  updatedAt: string;
};

/** GET /api/applications/:id/resume */
export type ApplicationResumeDTO = {
  resumeVersionId: string | null;
  resumes: ResumeOptionDTO[];
};