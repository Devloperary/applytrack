import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { connectDB } from "@/lib/db";
import { Application } from "@/models/Application";
import { createApplicationSchema } from "@/lib/validations/application";
import { ensureFollowUp } from "@/lib/reminders";
import { unauthorized, handleError } from "@/lib/api";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();
    await connectDB();

    const apps = await Application.find({ userId })
      .select("-description -timeline")
      .sort({ status: 1, order: 1 })
      .lean();

    return NextResponse.json(apps);
  } catch (err) {
    return handleError(err);
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();

    const data = createApplicationSchema.parse(await req.json());
    await connectDB();

    const last = await Application.findOne({ userId, status: data.status })
      .sort({ order: -1 })
      .select("order")
      .lean();

    const app = await Application.create({
      ...data,
      userId,
      order: (last?.order ?? -1) + 1,
      appliedAt: data.status !== "wishlist" ? new Date() : undefined,
      timeline: [{ type: "created", to: data.status }],
    });

    if (app.status === "applied") await ensureFollowUp(userId, app._id, app.company);

    return NextResponse.json(app, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}