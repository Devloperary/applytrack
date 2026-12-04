import { NextResponse } from "next/server";
import { sendDigests } from "@/lib/digest";
import { unauthorized, handleError } from "@/lib/api";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return unauthorized();

  try {
    const result = await sendDigests();
    console.log("Daily digest:", result);
    return NextResponse.json(result);
  } catch (err) {
    return handleError(err);
  }
}