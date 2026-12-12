import "server-only";
import mongoose from "mongoose";
import { env } from "@/server/lib/env";

/** One cached connection, reused across requests and hot reloads. */
const globalForMongo = globalThis as unknown as { mongoose?: Promise<typeof mongoose> };

export function connectDB(): Promise<typeof mongoose> {
  if (!globalForMongo.mongoose) {
    mongoose.set("strictQuery", true);
    globalForMongo.mongoose = mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10_000 }).catch((error) => {
      globalForMongo.mongoose = undefined;
      throw error;
    });
  }
  return globalForMongo.mongoose;
}
