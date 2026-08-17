import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { calculateEstimate, AnswerValidationError } from "@/lib/calculator";
import { errorMessage } from "@/lib/api-response";
import { getConfigVersion } from "@/lib/config-service";
import { createAnswerSnapshot } from "@/lib/lead-snapshot";
import { ensureSeeded } from "@/lib/seed";
import { verifyEstimateFlowToken } from "@/lib/session-token";
import { deliverLeadWebhook } from "@/lib/webhook";
import { LeadModel } from "@/models/Lead";

export const runtime = "nodejs";

const estimateSchema = z.object({
  config_version: z.number().int().min(1),
  flow_token: z.string().min(20),
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(30).regex(/^[+()\-\s\d.]+$/, "Enter a valid phone number."),
  email: z.string().trim().email().max(254),
  answers: z.record(z.string(), z.unknown()),
});

export async function POST(request: NextRequest) {
  try {
    const input = estimateSchema.parse(await request.json());
    if (!(await verifyEstimateFlowToken(input.flow_token, input.config_version))) {
      return NextResponse.json({ error: "This estimate session expired. Refresh and try again." }, { status: 409 });
    }
    const config = await getConfigVersion(input.config_version);
    if (!config) return NextResponse.json({ error: "This estimate configuration is no longer available." }, { status: 409 });

    const result = calculateEstimate(config, input.answers);
    await ensureSeeded();
    const externalId = `ld_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
    const lead = await LeadModel.create({
      external_id: externalId,
      captured_at: new Date(),
      config_version: config.config_version,
      name: input.name,
      phone: input.phone,
      email: input.email.toLowerCase(),
      answers: result.answers,
      answer_snapshot: createAnswerSnapshot(result.answers, config.questions),
      estimate_low: result.estimate_low,
      estimate_high: result.estimate_high,
      webhook_status: "not_configured",
    });

    const webhookStatus = await deliverLeadWebhook(config.business.webhook_url, {
      event: "lead.created",
      lead: {
        id: externalId,
        captured_at: lead.captured_at,
        config_version: config.config_version,
        name: input.name,
        phone: input.phone,
        email: input.email.toLowerCase(),
        answers: result.answers,
        estimate_low: result.estimate_low,
        estimate_high: result.estimate_high,
      },
    });
    if (webhookStatus !== "not_configured") {
      await LeadModel.updateOne({ _id: lead._id }, { $set: { webhook_status: webhookStatus } });
    }

    return NextResponse.json(
      {
        lead_id: externalId,
        estimate_low: result.estimate_low,
        estimate_high: result.estimate_high,
        currency: config.business.currency,
      },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof AnswerValidationError) {
      return NextResponse.json({ error: error.message, fields: error.fieldErrors }, { status: 400 });
    }
    const response = errorMessage(error);
    return NextResponse.json(response.body, { status: response.status });
  }
}
