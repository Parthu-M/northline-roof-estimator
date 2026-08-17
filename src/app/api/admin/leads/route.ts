import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { errorMessage } from "@/lib/api-response";
import { ensureSeeded } from "@/lib/seed";
import { LeadModel } from "@/models/Lead";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await requireAdmin(request))) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    await ensureSeeded();
    const leads = await LeadModel.find({}, { _id: 0 }).sort({ captured_at: -1 }).limit(1_000).lean();
    return NextResponse.json(leads, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const response = errorMessage(error);
    return NextResponse.json(response.body, { status: response.status });
  }
}
