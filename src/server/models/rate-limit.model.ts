import "server-only";
import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";

/** Fixed-window counters for rate limiting. Records remove themselves when the window ends. */
const rateLimitSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true },
});
rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type RateLimitRecord = InferSchemaType<typeof rateLimitSchema>;
export const RateLimit =
  (models.RateLimit as Model<RateLimitRecord>) || model<RateLimitRecord>("RateLimit", rateLimitSchema, "rate_limits");
