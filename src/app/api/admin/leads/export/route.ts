import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { LeadModel } from "@/models/Lead";

export const runtime = "nodejs";

function csvCell(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET(request: NextRequest) {
  if (!(await requireAdmin(request))) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  await ensureSeeded();
  const leads = await LeadModel.find({}, { _id: 0 }).sort({ captured_at: -1 }).lean();
  const header = ["Lead ID", "Captured at", "Config version", "Name", "Phone", "Email", "Estimate low", "Estimate high", "Answers", "Webhook status"];
  const rows = leads.map((lead) => [
    lead.external_id,
    lead.captured_at.toISOString(),
    lead.config_version,
    lead.name,
    lead.phone,
    lead.email,
    lead.estimate_low,
    lead.estimate_high,
    lead.answer_snapshot.map((answer: { label: string; display_value: string }) => `${answer.label}: ${answer.display_value}`).join(" | "),
    lead.webhook_status,
  ]);
  const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="northline-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
