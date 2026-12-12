import "server-only";
import { RateLimit } from "@/server/models/rate-limit.model";
import { AppError } from "./http";

/**
 * Fixed-window rate limit stored in MongoDB. Throws 429 once `limit` requests are used up
 * for `key` within `windowSeconds`.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  const now = new Date();
  let record = await RateLimit.findOneAndUpdate(
    { key, expiresAt: { $gt: now } },
    { $inc: { count: 1 } },
    { returnDocument: "after" },
  ).lean();
  if (!record) {
    record = await RateLimit.findOneAndUpdate(
      { key },
      { $set: { count: 1, expiresAt: new Date(now.getTime() + windowSeconds * 1000) } },
      { upsert: true, returnDocument: "after" },
    ).lean();
  }
  if (record && record.count > limit) {
    const retryAfter = Math.max(1, Math.ceil((record.expiresAt.getTime() - now.getTime()) / 1000));
    throw new AppError(429, "rate_limited", "Too many attempts. Please wait a few minutes and try again.", { retryAfter });
  }
}
