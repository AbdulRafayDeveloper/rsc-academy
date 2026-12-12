import "server-only";
import { model, models, Schema, type InferSchemaType, type Model } from "mongoose";

/** A parent's request to delete their account and children's data (UK GDPR). */
const dataRequestSchema = new Schema(
  {
    parentId: { type: Schema.Types.ObjectId, ref: "Parent", required: true, index: true },
    kind: { type: String, enum: ["deletion"], required: true },
    status: { type: String, enum: ["received", "completed"], default: "received" },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

export type DataRequestRecord = InferSchemaType<typeof dataRequestSchema>;
export const DataRequest =
  (models.DataRequest as Model<DataRequestRecord>) || model<DataRequestRecord>("DataRequest", dataRequestSchema, "data_requests");
