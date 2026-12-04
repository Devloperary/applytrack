import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const DAILY_LIMIT = Number(process.env.MATCH_DAILY_LIMIT) || 10;
const isProd = process.env.NODE_ENV === "production";

// No limiter in local dev when Upstash isn't configured
const limiter =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Ratelimit({
        redis: Redis.fromEnv(),
        limiter: Ratelimit.slidingWindow(DAILY_LIMIT, "1 d"),
        prefix: "applytrack:match",
      })
    : null;

export type MatchLimit = {
  ok: boolean;
  remaining: number | null; // null = no limiter (dev)
  retryAfterSec: number | null; // set only when blocked
};

export async function checkMatchLimit(userId: string): Promise<MatchLimit> {
  if (!limiter) {
    // In production, never call the AI without a limit
    if (isProd) {
      throw new Error(
        "Rate limiting is not configured: set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN",
      );
    }
    return { ok: true, remaining: null, retryAfterSec: null };
  }

  const { success, remaining, reset } = await limiter.limit(userId);
  return {
    ok: success,
    remaining,
    retryAfterSec: success
      ? null
      : Math.max(1, Math.ceil((reset - Date.now()) / 1000)), // reset is a ms timestamp
  };
}