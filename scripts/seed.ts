import { config as loadEnv } from "dotenv";
import mongoose from "mongoose";
import { ensureSeeded } from "../src/lib/seed";

loadEnv({ path: ".env.local", quiet: true });
await ensureSeeded();
console.log("Seed configuration v3 and historical leads are ready.");
await mongoose.disconnect();
