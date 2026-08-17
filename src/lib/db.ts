import mongoose from "mongoose";
import { env } from "@/lib/env";

declare global {
  var __wantaceMongoose: { connection: typeof mongoose | null; promise: Promise<typeof mongoose> | null } | undefined;
}

const cache = global.__wantaceMongoose ?? { connection: null, promise: null };
global.__wantaceMongoose = cache;

export async function connectDb() {
  if (cache.connection) return cache.connection;
  if (!cache.promise) {
    cache.promise = mongoose.connect(env().MONGODB_URI, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 8_000,
    });
  }

  try {
    cache.connection = await cache.promise;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
  return cache.connection;
}
