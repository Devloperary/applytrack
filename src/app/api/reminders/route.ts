import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { Application } from "@/models/Application";
import { Reminder } from "@/models/Reminder";
import { createReminderSchema } from "@/lib/validations/reminder";
import { unauthorized, notFound, handleError } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();

    const applicationId = new URL(req.url).searchParams.get("applicationId");
    if (!applicationId || !isValidObjectId(applicationId)) {
      return NextResponse.json({ error: "applicationId is required" }, { status: 400 });
    }

    await connectDB();
    const reminders = await Reminder.find({ userId, applicationId }).sort({ done: 1, dueAt: 1 }).lean();
    return NextResponse.json(reminders);
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();

    const data = createReminderSchema.parse(await req.json());
    await connectDB();

    // Users can only add reminders to their own applications
    const owns = await Application.exists({ _id: data.applicationId, userId });
    if (!owns) return notFound();

    const reminder = await Reminder.create({ ...data, userId });
    return NextResponse.json(reminder, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}