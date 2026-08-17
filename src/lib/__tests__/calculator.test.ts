import { describe, expect, it } from "vitest";
import { seedConfig } from "@/data/seed";
import { AnswerValidationError, calculateEstimate } from "@/lib/calculator";
import type { AppConfig } from "@/types/config";

function configCopy() {
  return structuredClone(seedConfig);
}

const validAnswers = {
  roof_area: 2100,
  material: "asphalt_arch",
  pitch: "medium",
  layers: "1",
  stories: "2",
};

describe("calculateEstimate", () => {
  it("applies material waste, tear-off, pitch, stories, permit, and range spread", () => {
    const result = calculateEstimate(configCopy(), validAnswers);
    expect(result.breakdown.midpoint).toBeCloseTo(19756.8224, 4);
    expect(result.estimate_low).toBe(17386);
    expect(result.estimate_high).toBe(22128);
  });

  it("normalizes numeric strings in legacy pricing data", () => {
    const config = configCopy();
    const pitch = config.questions.find((question) => question.key === "pitch");
    const medium = pitch?.options?.find((option) => option.value === "medium");
    if (medium) medium.multiplier = "1.12" as unknown as number;
    expect(calculateEstimate(config, validAnswers).estimate_low).toBe(17386);
  });

  it("rejects values outside database-configured bounds", () => {
    expect(() => calculateEstimate(configCopy(), { ...validAnswers, roof_area: 12001 }))
      .toThrow(AnswerValidationError);
    try {
      calculateEstimate(configCopy(), { ...validAnswers, roof_area: 12001 });
    } catch (error) {
      expect((error as AnswerValidationError).fieldErrors.roof_area).toContain("12,000");
    }
  });

  it("rejects tampered select values and unknown answer keys", () => {
    expect(() => calculateEstimate(configCopy(), { ...validAnswers, material: "free_roof" }))
      .toThrow(AnswerValidationError);
    expect(() => calculateEstimate(configCopy(), { ...validAnswers, injected_rate: 0 }))
      .toThrow(AnswerValidationError);
  });

  it("uses a configured neutral fallback when a pricing question is hidden", () => {
    const config = configCopy();
    const pitch = config.questions.find((question) => question.key === "pitch");
    if (pitch) pitch.active = false;
    const answers = Object.fromEntries(Object.entries(validAnswers).filter(([key]) => key !== "pitch"));
    const result = calculateEstimate(config, answers);
    expect(result.breakdown.multiplier).toBeCloseTo(1.08);
    expect(result.estimate_low).toBeLessThan(17386);
  });

  it("lets a newly configured choice add a flat fee without new calculator code", () => {
    const config = configCopy();
    config.questions.push({
      key: "skylight",
      label: "Add a skylight?",
      type: "select",
      required: true,
      active: true,
      order: 6,
      pricing_role: "adjustment",
      options: [
        { value: "no", label: "No" },
        { value: "yes", label: "Yes", flat_fee: 900 },
      ],
    });
    const without = calculateEstimate(config, { ...validAnswers, skylight: "no" });
    const withSkylight = calculateEstimate(config, { ...validAnswers, skylight: "yes" });
    expect(withSkylight.breakdown.midpoint - without.breakdown.midpoint).toBe(900);
  });

  it("fails deliberately when configuration has no usable square-foot rate", () => {
    const config = configCopy();
    for (const question of config.questions) {
      for (const option of question.options ?? []) delete option.rate_per_sqft;
    }
    expect(() => calculateEstimate(config as AppConfig, validAnswers)).toThrow(AnswerValidationError);
  });
});
