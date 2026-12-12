import "server-only";
import { model, models, Schema, type HydratedDocument, type InferSchemaType, type Model } from "mongoose";

/** One login session. Holds the SHA-256 hash of the current refresh token, never the token itself. */
const sessionSchema = new Schema(
  {
    userType: { type: String, enum: ["admin", "parent", "child"], required: true },
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    /** Set for child sessions, so a parent can end their children's sessions. */
    parentId: { type: Schema.Types.ObjectId, index: true },
    tokenHash: { type: String, required: true, unique: true },
    /** Shared by every token in one rotation chain; used to revoke the chain on reuse. */
    familyId: { type: String, required: true, index: true },
    /** Idle limit: pushed forward on every refresh. */
    expiresAt: { type: Date, required: true },
    /** Hard limit for the whole chain (admin only); refreshes never go past it. */
    maxExpiresAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
    replacedAt: { type: Date, default: null },
    userAgent: { type: String },
    ip: { type: String },
  },
  { timestamps: true },
);
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type SessionRecord = InferSchemaType<typeof sessionSchema>;
export type SessionDoc = HydratedDocument<SessionRecord>;
export const Session = (models.Session as Model<SessionRecord>) || model<SessionRecord>("Session", sessionSchema, "sessions");
