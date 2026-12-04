import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { REMINDER_TYPES } from "@/lib/constants";

const reminderSchema = new Schema(
  {
    userId: { type: String, required: true },
    applicationId: { type: Schema.Types.ObjectId, ref: "Application", required: true },
    type: { type: String, enum: REMINDER_TYPES, default: "custom" },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    dueAt: { type: Date, required: true },
    done: { type: Boolean, default: false },
    emailedAt: { type: Date, default: null }, // stops the same reminder being emailed twice
  },
  { timestamps: true }
);

reminderSchema.index({ userId: 1, done: 1, dueAt: 1 });    // dashboard strip
reminderSchema.index({ done: 1, emailedAt: 1, dueAt: 1 }); // daily digest
reminderSchema.index({ applicationId: 1 });                 // detail panel

export type ReminderDocType = InferSchemaType<typeof reminderSchema>;

export const Reminder: Model<ReminderDocType> =
  (models.Reminder as Model<ReminderDocType>) || model<ReminderDocType>("Reminder", reminderSchema);