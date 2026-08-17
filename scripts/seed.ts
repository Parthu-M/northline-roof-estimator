import "dotenv/config";
import mongoose from "mongoose";
import { ensureSeeded } from "../src/lib/seed";

await ensureSeeded();
console.log("Seed configuration v3 and historical leads are ready.");
await mongoose.disconnect();
