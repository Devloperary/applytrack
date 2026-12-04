import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { Reminder } from "@/models/Reminder";
import { updateReminderSchema } from "@/lib/validations/reminder";
import { unauthorized, notFound, handleError } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();
    const { id } = await params;
    if (!isValidObjectId(id)) return notFound();

    const { done } = updateReminderSchema.parse(await req.json());
    await connectDB();

    const reminder = await Reminder.findOneAndUpdate(
      { _id: id, userId },
      { $set: { done } },
      { returnDocument: "after" }
    ).lean();

    return reminder ? NextResponse.json(reminder) : notFound();
  } catch (err) {
    return handleError(err);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();
    const { id } = await params;
    if (!isValidObjectId(id)) return notFound();

    await connectDB();
    const result = await Reminder.deleteOne({ _id: id, userId });
    if (result.deletedCount === 0) return notFound();
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return handleError(err);
  }
}