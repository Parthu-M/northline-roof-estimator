import { NextResponse } from "next/server";
import { getActiveConfig, toPublicConfig } from "@/lib/config-service";
import { createEstimateFlowToken } from "@/lib/session-token";
import { errorMessage } from "@/lib/api-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getActiveConfig();
    const flowToken = await createEstimateFlowToken(config.config_version);
    return NextResponse.json(
      { ...toPublicConfig(config), flow_token: flowToken },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const response = errorMessage(error);
    return NextResponse.json(response.body, { status: response.status });
  }
}
