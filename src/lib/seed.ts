import { seedConfig, seedLeads } from "@/data/seed";
import { connectDb } from "@/lib/db";
import { createAnswerSnapshot } from "@/lib/lead-snapshot";
import { ConfigModel, ConfigStateModel } from "@/models/Config";
import { LeadModel } from "@/models/Lead";

let seeding: Promise<void> | null = null;

export async function ensureSeeded() {
  if (!seeding) {
    seeding = (async () => {
      await connectDb();
      await ConfigModel.updateOne(
        { config_version: seedConfig.config_version },
        { $setOnInsert: seedConfig },
        { upsert: true },
      );
      await ConfigStateModel.updateOne(
        { _id: "global" },
        { $setOnInsert: { active_version: seedConfig.config_version } },
        { upsert: true },
      );
      await LeadModel.bulkWrite(
        seedLeads.map((lead) => ({
          updateOne: {
            filter: { external_id: lead.external_id },
            update: {
              $setOnInsert: {
                ...lead,
                answer_snapshot: createAnswerSnapshot(lead.answers, seedConfig.questions),
                webhook_status: "not_configured",
              },
            },
            upsert: true,
          },
        })),
      );
    })().catch((error) => {
      seeding = null;
      throw error;
    });
  }
  await seeding;
}
