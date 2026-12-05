import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const MatchSchema = new Schema(
  {
    userId: { type: String, required: true },
    applicationId: { type: Schema.Types.ObjectId, ref: "Application", required: true },
    // Exact text sent to the AI (pasted, or generated from a resume version)
    resumeText: { type: String, required: true },
    // Set when the match used a saved resume; null for pasted text
    resumeVersionId: { type: Schema.Types.ObjectId, ref: "Resume", default: null },
    resumeTitle: { type: String, default: "" }, // kept so the result still reads well if the resume is deleted
    resumeUpdatedAt: { type: Date, default: null }, // resume version at match time → "edited since" check
    model: { type: String, default: null },
    score: { type: Number, required: true },
    summary: { type: String, default: "" },
    matchedSkills: { type: [String], default: [] },
    missingKeywords: { type: [String], default: [] },
    bulletSuggestions: {
      type: [{ original: String, improved: String, _id: false }],
      default: [],
    },
  },
  { timestamps: true }
);

MatchSchema.index({ userId: 1, applicationId: 1, createdAt: -1 });
MatchSchema.index({ userId: 1, createdAt: -1 });

export type MatchDoc = InferSchemaType<typeof MatchSchema>;
export const Match: Model<MatchDoc> = (models.Match as Model<MatchDoc>) ?? model<MatchDoc>("Match", MatchSchema);