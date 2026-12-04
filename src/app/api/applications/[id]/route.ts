import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { Application } from "@/models/Application";
import { Reminder } from "@/models/Reminder";
import { updateApplicationSchema } from "@/lib/validations/application";
import {Match} from "@/models/Match";
import { unauthorized, notFound, handleError } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();
    const { id } = await params;
    if (!isValidObjectId(id)) return notFound();

    await connectDB();
    const app = await Application.findOne({ _id: id, userId }).lean();
    return app ? NextResponse.json(app) : notFound();
  } catch (err) {
    return handleError(err);
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();
    const { id } = await params;
    if (!isValidObjectId(id)) return notFound();

    const data = updateApplicationSchema.parse(await req.json());
    await connectDB();

    const app = await Application.findOneAndUpdate(
      { _id: id, userId },
      { $set: data },
      { returnDocument: "after", runValidators: true }
    ).lean();

    return app ? NextResponse.json(app) : notFound();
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
    const app = await Application.findOneAndDelete({ _id: id, userId });
    if (!app) return notFound();

    await Promise.all([
      Application.updateMany(
        { userId, status: app.status, order: { $gt: app.order } },
        { $inc: { order: -1 } }
      ),
      Reminder.deleteMany({ userId, applicationId: app._id }),
    ]);
    await Match.deleteMany({ userId, applicationId: id });
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return handleError(err);
  }
}