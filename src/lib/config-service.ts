import type { AppConfig, PublicConfig } from "@/types/config";
import { editableConfigSchema, type EditableConfigInput } from "@/lib/config-schema";
import { ensureSeeded } from "@/lib/seed";
import { ConfigModel, ConfigStateModel } from "@/models/Config";

export class ConfigConflictError extends Error {}

function plainConfig(value: unknown): AppConfig {
  const config = JSON.parse(JSON.stringify(value));
  delete config._id;
  return config as AppConfig;
}

export async function getActiveConfig() {
  await ensureSeeded();
  const state = await ConfigStateModel.findById("global").lean();
  if (!state) throw new Error("Configuration state is missing.");
  const config = await ConfigModel.findOne({ config_version: state.active_version }).lean();
  if (!config) throw new Error("Active configuration is missing.");
  return plainConfig(config);
}

export async function getConfigVersion(version: number) {
  await ensureSeeded();
  const config = await ConfigModel.findOne({ config_version: version }).lean();
  return config ? plainConfig(config) : null;
}

export function toPublicConfig(config: AppConfig): PublicConfig {
  return {
    config_version: config.config_version,
    business: {
      name: config.business.name,
      region: config.business.region,
      currency: config.business.currency,
      phone: config.business.phone,
    },
    estimator_copy: config.estimator_copy,
    contact_fields: [...config.contact_fields].sort((a, b) => a.order - b.order),
    questions: config.questions
      .filter((question) => question.active)
      .sort((a, b) => a.order - b.order)
      .map((question) => ({
        key: question.key,
        label: question.label,
        type: question.type,
        unit: question.unit,
        required: question.required,
        min: question.min,
        max: question.max,
        active: question.active,
        order: question.order,
        options: question.options?.map(({ value, label }) => ({ value, label })),
      })),
  };
}

export async function updateConfig(input: EditableConfigInput, changedBy: string) {
  const parsed = editableConfigSchema.parse(input);
  await ensureSeeded();
  const state = await ConfigStateModel.findById("global").lean();
  if (!state || state.active_version !== parsed.base_version) {
    throw new ConfigConflictError("The configuration changed since you opened it. Refresh before saving.");
  }

  const nextVersion = parsed.base_version + 1;
  await ConfigModel.create({
    config_version: nextVersion,
    business: parsed.business,
    estimator_copy: parsed.estimator_copy,
    contact_fields: parsed.contact_fields,
    questions: parsed.questions,
    modifiers: parsed.modifiers,
    changed_by: changedBy,
  });

  const activated = await ConfigStateModel.updateOne(
    { _id: "global", active_version: parsed.base_version },
    { $set: { active_version: nextVersion } },
  );
  if (activated.modifiedCount !== 1) {
    await ConfigModel.deleteOne({ config_version: nextVersion });
    throw new ConfigConflictError("Another user saved first. Refresh and try again.");
  }
  return getActiveConfig();
}

export async function getConfigHistory() {
  await ensureSeeded();
  const state = await ConfigStateModel.findById("global").lean();
  const versions = await ConfigModel.find({}, { config_version: 1, created_at: 1, changed_by: 1 })
    .sort({ config_version: -1 })
    .lean();
  return versions.map((version) => ({
    config_version: version.config_version,
    created_at: version.created_at,
    changed_by: version.changed_by,
    active: version.config_version === state?.active_version,
  }));
}
