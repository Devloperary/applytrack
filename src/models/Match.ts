import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const MatchSchema = new Schema(
  {
    userId: { type: String, required: true },
    applicationId: { type: Schema.Types.ObjectId, ref: "Application", required: true },
    resumeText: { type: String, required: true },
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