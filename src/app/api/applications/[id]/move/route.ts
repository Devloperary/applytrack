import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { Application } from "@/models/Application";
import { moveApplicationSchema } from "@/lib/validations/application";
import { ensureFollowUp, closeFollowUps } from "@/lib/reminders";
import { unauthorized, notFound, handleError } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

const REPLIED = ["oa", "interview", "offer", "rejected"];

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();
    const { id } = await params;
    if (!isValidObjectId(id)) return notFound();

    const { status, order } = moveApplicationSchema.parse(await req.json());
    await connectDB();

    const app = await Application.findOne({ _id: id, userId });
    if (!app) return notFound();
    const from = app.status;

    await Application.updateMany(
      { userId, status: from, order: { $gt: app.order }, _id: { $ne: app._id } },
      { $inc: { order: -1 } }
    );
    await Application.updateMany(
      { userId, status, order: { $gte: order }, _id: { $ne: app._id } },
      { $inc: { order: 1 } }
    );

    app.status = status;
    app.order = order;
    if (from !== status) {
      app.timeline.push({ type: "status_change", from, to: status, at: new Date() });
      if (from === "wishlist" && !app.appliedAt) app.appliedAt = new Date();
    }
    await app.save();

    // Automatic follow-up rules
    if (from !== status) {
      if (status === "applied") await ensureFollowUp(userId, app._id, app.company);
      if (REPLIED.includes(status)) await closeFollowUps(userId, app._id);
    }

    return NextResponse.json(app);
  } catch (err) {
    return handleError(err);
  }
}