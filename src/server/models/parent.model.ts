import "server-only";
import { model, models, Schema, type HydratedDocument, type InferSchemaType, type Model } from "mongoose";

const parentSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    familyCode: { type: String, required: true, unique: true },
    /** What the parent agreed to at sign-up, and when. */
    consent: {
      type: new Schema(
        {
          termsVersion: { type: String, required: true },
          privacyVersion: { type: String, required: true },
          acceptedAt: { type: Date, required: true },
          marketingOptIn: { type: Boolean, default: false },
        },
        { _id: false },
      ),
      required: true,
    },
    passwordChangedAt: { type: Date },
  },
  { timestamps: true },
);

export type ParentRecord = InferSchemaType<typeof parentSchema>;
export type ParentDoc = HydratedDocument<ParentRecord>;
export const Parent = (models.Parent as Model<ParentRecord>) || model<ParentRecord>("Parent", parentSchema, "parents");
