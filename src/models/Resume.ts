import { Schema, model, models, type InferSchemaType, type Model, type Types } from "mongoose";
import { RESUME_SECTIONS, RESUME_TEMPLATES, DEFAULT_SECTION_ORDER } from "@/lib/resume-constants";

const text = () => ({ type: String, default: "" });
const list = () => ({ type: [String], default: [] as string[] });
const sub = { _id: false, id: false } as const; // `id` is a real field, not Mongoose's virtual

const personalSchema = new Schema(
  {
    fullName: text(),
    headline: text(),
    email: text(),
    phone: text(),
    location: text(),
    website: text(),
    linkedin: text(),
    github: text(),
  },
  sub
);

const educationSchema = new Schema(
  {
    id: { type: String, required: true },
    institution: text(),
    degree: text(),
    field: text(),
    location: text(),
    startDate: text(),
    endDate: text(),
    score: text(),
    highlights: list(),
  },
  sub
);

const experienceSchema = new Schema(
  {
    id: { type: String, required: true },
    company: text(),
    role: text(),
    location: text(),
    startDate: text(),
    endDate: text(),
    current: { type: Boolean, default: false },
    bullets: list(),
  },
  sub
);

const projectSchema = new Schema(
  {
    id: { type: String, required: true },
    name: text(),
    link: text(),
    tech: list(),
    startDate: text(),
    endDate: text(),
    bullets: list(),
  },
  sub
);

const skillGroupSchema = new Schema(
  {
    id: { type: String, required: true },
    category: text(),
    items: list(),
  },
  sub
);

const achievementSchema = new Schema(
  {
    id: { type: String, required: true },
    title: text(),
    date: text(),
    description: text(),
  },
  sub
);

const certificationSchema = new Schema(
  {
    id: { type: String, required: true },
    name: text(),
    issuer: text(),
    date: text(),
    link: text(),
  },
  sub
);

const resumeSchema = new Schema(
  {
    userId: { type: String, required: true }, // Clerk user ID
    title: { type: String, required: true, trim: true, maxlength: 80 },
    targetRole: text(),
    template: { type: String, enum: RESUME_TEMPLATES, default: "professional" },
    sectionOrder: {
      type: [{ type: String, enum: RESUME_SECTIONS }],
      default: () => [...DEFAULT_SECTION_ORDER],
    },
    hiddenSections: { type: [{ type: String, enum: RESUME_SECTIONS }], default: [] },
    personal: { type: personalSchema, default: () => ({}) },
    summary: text(),
    education: { type: [educationSchema], default: [] },
    experience: { type: [experienceSchema], default: [] },
    projects: { type: [projectSchema], default: [] },
    skills: { type: [skillGroupSchema], default: [] },
    achievements: { type: [achievementSchema], default: [] },
    certifications: { type: [certificationSchema], default: [] },
    baseResumeId: { type: Schema.Types.ObjectId, ref: "Resume", default: null }, // set by "Duplicate"
  },
  { timestamps: true }
);

resumeSchema.index({ userId: 1, updatedAt: -1 }); // list page, newest first

export type ResumeType = InferSchemaType<typeof resumeSchema>;
export type ResumeLean = ResumeType & { _id: Types.ObjectId; createdAt: Date; updatedAt: Date };

export const Resume: Model<ResumeType> =
  (models.Resume as Model<ResumeType>) || model<ResumeType>("Resume", resumeSchema);