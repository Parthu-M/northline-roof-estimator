import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { errorMessage } from "@/lib/api-response";
import { getConfigHistory } from "@/lib/config-service";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!(await requireAdmin(request))) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    return NextResponse.json(await getConfigHistory(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const response = errorMessage(error);
    return NextResponse.json(response.body, { status: response.status });
  }
}
