import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { sendDigests } from "@/lib/digest";
import { unauthorized, handleError } from "@/lib/api";

export async function POST() {
  const { userId } = await auth();
  if (!userId) return unauthorized();

  try {
    const result = await sendDigests({ onlyUserId: userId });
    return NextResponse.json(result);
  } catch (err) {
    return handleError(err);
  }
}