import { describe, expect, it } from "vitest";
import { seedConfig } from "@/data/seed";
import { editableConfigSchema } from "@/lib/config-schema";
import { toPublicConfig } from "@/lib/config-service";

describe("configuration boundaries", () => {
  it("removes every pricing field and private webhook from the public payload", () => {
    const publicConfig = toPublicConfig(structuredClone(seedConfig));
    const serialized = JSON.stringify(publicConfig);
    expect(serialized).not.toContain("rate_per_sqft");
    expect(serialized).not.toContain("tear_off_per_sqft");
    expect(serialized).not.toContain("multiplier");
    expect(serialized).not.toContain("permit_flat_fee");
    expect(serialized).not.toContain("webhook_url");
    expect(publicConfig.questions).toHaveLength(5);
  });

  it("accepts a complete new configurable question", () => {
    const config = structuredClone(seedConfig);
    config.questions.push({
      key: "gutter_replace",
      label: "Should we include gutters?",
      type: "select",
      required: false,
      active: true,
      order: 6,
      pricing_role: "adjustment",
      options: [
        { value: "no", label: "No" },
        { value: "yes", label: "Yes", rate_per_sqft: 1.25 },
      ],
    });
    const result = editableConfigSchema.safeParse({
      base_version: config.config_version,
      business: config.business,
      estimator_copy: config.estimator_copy,
      contact_fields: config.contact_fields,
      questions: config.questions,
      modifiers: config.modifiers,
    });
    expect(result.success).toBe(true);
  });

  it("rejects duplicate keys and an inactive pricing-area field", () => {
    const config = structuredClone(seedConfig);
    config.questions[0].active = false;
    config.questions[1].key = config.questions[0].key;
    const result = editableConfigSchema.safeParse({
      base_version: 3,
      business: config.business,
      estimator_copy: config.estimator_copy,
      contact_fields: config.contact_fields,
      questions: config.questions,
      modifiers: config.modifiers,
    });
    expect(result.success).toBe(false);
  });
});
