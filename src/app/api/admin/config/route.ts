import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, requestHasTrustedOrigin } from "@/lib/auth";
import { errorMessage } from "@/lib/api-response";
import { ConfigConflictError, getActiveConfig, updateConfig } from "@/lib/config-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await requireAdmin(request);
  if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    return NextResponse.json(await getActiveConfig(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const response = errorMessage(error);
    return NextResponse.json(response.body, { status: response.status });
  }
}

export async function PUT(request: NextRequest) {
  const session = await requireAdmin(request);
  if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (!requestHasTrustedOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const updated = await updateConfig(await request.json(), session.username);
    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof ConfigConflictError) return NextResponse.json({ error: error.message }, { status: 409 });
    const response = errorMessage(error);
    return NextResponse.json(response.body, { status: response.status });
  }
}
