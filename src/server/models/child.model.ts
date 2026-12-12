import "server-only";
import { model, models, Schema, type HydratedDocument, type InferSchemaType, type Model } from "mongoose";
import { AVATAR_IDS, YEAR_GROUPS } from "@/config/accounts";

const childSchema = new Schema(
  {
    parentId: { type: Schema.Types.ObjectId, ref: "Parent", required: true, index: true },
    nickname: { type: String, required: true, trim: true },
    yearGroup: { type: Number, required: true, enum: [...YEAR_GROUPS] },
    avatarId: { type: String, required: true, enum: [...AVATAR_IDS] },
    pinHash: { type: String, required: true, select: false },
    failedPinAttempts: { type: Number, default: 0 },
    lockedAt: { type: Date, default: null },
    goal: { type: String, trim: true },
  },
  { timestamps: true },
);

export type ChildRecord = InferSchemaType<typeof childSchema>;
export type ChildDoc = HydratedDocument<ChildRecord>;
export const Child = (models.Child as Model<ChildRecord>) || model<ChildRecord>("Child", childSchema, "children");
