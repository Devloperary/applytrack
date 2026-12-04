import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { sendDigests } from "@/lib/digest";
import { unauthorized, handleError } from "@/lib/api";

export async function POST() {
  try {
    const { userId } = await auth();
    if (!userId) return unauthorized();
    return NextResponse.json(await sendDigests({ onlyUserId: userId }));
  } catch (err) {
    return handleError(err);
  }
}