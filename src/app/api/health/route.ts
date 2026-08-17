import { NextResponse } from "next/server";
import { connectDb } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const mongoose = await connectDb();
    await mongoose.connection.db?.admin().ping();
    return NextResponse.json({ status: "ok", database: "connected" });
  } catch {
    return NextResponse.json({ status: "error", database: "unavailable" }, { status: 503 });
  }
}
