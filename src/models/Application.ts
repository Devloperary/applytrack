import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { STATUSES } from "@/lib/constants";

const timelineSchema = new Schema(
  {
    type: { type: String, enum: ["created", "status_change", "note"], required: true },
    from: { type: String, enum: STATUSES },
    to: { type: String, enum: STATUSES },
    note: String,
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const applicationSchema = new Schema(
  {
    userId: { type: String, required: true, index: true }, // Clerk user ID
    company: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, required: true, trim: true, maxlength: 120 },
    jobUrl: String,
    description: String,
    location: String,
    compensation: String, // salary or stipend, free text
    source: String,       // LinkedIn, referral, careers page...
    deadline: Date,
    appliedAt: Date,
    status: { type: String, enum: STATUSES, default: "wishlist", required: true },
    order: { type: Number, default: 0 },  // position inside its Kanban column
    referral: { name: String, contact: String },
    recruiter: { name: String, email: String, linkedin: String },
    notes: String,
    resumeVersionId: { type: Schema.Types.ObjectId, ref: "Resume", default: null }, // ResumeForge: Resume._id
    timeline: [timelineSchema],
  },
  { timestamps: true }
);

applicationSchema.index({ userId: 1, status: 1, order: 1 }); // loading the board
applicationSchema.index({ userId: 1, deadline: 1 });         // reminders later

export type ApplicationType = InferSchemaType<typeof applicationSchema>;

export const Application: Model<ApplicationType> =
  (models.Application as Model<ApplicationType>) || model<ApplicationType>("Application", applicationSchema);