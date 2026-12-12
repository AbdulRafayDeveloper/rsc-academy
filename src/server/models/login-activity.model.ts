import "server-only";
import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";

/** Child sign-in history, shown to the parent and the admin. */
const loginActivitySchema = new Schema(
  {
    childId: { type: Schema.Types.ObjectId, ref: "Child", required: true, index: true },
    parentId: { type: Schema.Types.ObjectId, ref: "Parent", required: true, index: true },
    outcome: { type: String, enum: ["success", "wrong_pin", "locked", "unlocked", "pin_reset"], required: true },
    method: { type: String, enum: ["who_is_learning", "family_code", "parent", "admin"], required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export type LoginActivityRecord = InferSchemaType<typeof loginActivitySchema>;
export const LoginActivity =
  (models.LoginActivity as Model<LoginActivityRecord>) ||
  model<LoginActivityRecord>("LoginActivity", loginActivitySchema, "login_activity");
