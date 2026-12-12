import "server-only";
import { model, models, Schema, type HydratedDocument, type InferSchemaType, type Model } from "mongoose";

const adminSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    status: { type: String, enum: ["active", "disabled"], default: "active" },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

export type AdminRecord = InferSchemaType<typeof adminSchema>;
export type AdminDoc = HydratedDocument<AdminRecord>;
export const Admin = (models.Admin as Model<AdminRecord>) || model<AdminRecord>("Admin", adminSchema, "admins");
