import type { AppConfig, ConfigOption, ConfigQuestion } from "@/types/config";

export class AnswerValidationError extends Error {
  constructor(public fieldErrors: Record<string, string>) {
    super("Please correct the highlighted answers.");
    this.name = "AnswerValidationError";
  }
}

function isMissing(value: unknown) {
  return value === undefined || value === null || value === "";
}

export function validateAnswers(config: AppConfig, incoming: Record<string, unknown>) {
  const activeQuestions = config.questions.filter((question) => question.active);
  const allowedKeys = new Set(activeQuestions.map((question) => question.key));
  const errors: Record<string, string> = {};
  const answers: Record<string, string | number> = {};

  for (const key of Object.keys(incoming)) {
    if (!allowedKeys.has(key)) errors[key] = "This question is not part of this estimate.";
  }

  for (const question of activeQuestions) {
    const value = incoming[question.key];
    if (isMissing(value)) {
      if (question.required) errors[question.key] = "This answer is required.";
      continue;
    }

    if (question.type === "number") {
      const number = typeof value === "number" ? value : Number(value);
      if (!Number.isFinite(number)) errors[question.key] = "Enter a valid number.";
      else if (question.min !== undefined && number < question.min) errors[question.key] = `Enter at least ${question.min.toLocaleString("en-US")}.`;
      else if (question.max !== undefined && number > question.max) errors[question.key] = `Enter no more than ${question.max.toLocaleString("en-US")}.`;
      else answers[question.key] = number;
      continue;
    }

    const stringValue = String(value);
    if (!question.options?.some((option) => option.value === stringValue)) {
      errors[question.key] = "Choose one of the available options.";
    } else {
      answers[question.key] = stringValue;
    }
  }

  if (Object.keys(errors).length) throw new AnswerValidationError(errors);
  return answers;
}

function chosenOption(question: ConfigQuestion, answers: Record<string, string | number>): ConfigOption | undefined {
  const value = question.active ? answers[question.key] : question.default_value;
  if (isMissing(value)) return undefined;
  return question.options?.find((option) => option.value === String(value));
}

export function calculateEstimate(config: AppConfig, rawAnswers: Record<string, unknown>) {
  const answers = validateAnswers(config, rawAnswers);
  const areaQuestion = config.questions.find((question) => question.pricing_role === "area");
  const areaValue = areaQuestion?.active ? answers[areaQuestion.key] : areaQuestion?.default_value;
  const area = Number(areaValue);
  if (!Number.isFinite(area) || area <= 0) {
    throw new AnswerValidationError({ [areaQuestion?.key ?? "area"]: "A valid roof area is required." });
  }

  let ratePerSqft = 0;
  let tearOffPerSqft = 0;
  let multiplier = 1;
  let flatFees = 0;

  for (const question of config.questions.filter((item) => item.pricing_role === "adjustment")) {
    const option = chosenOption(question, answers);
    if (!option) continue;
    ratePerSqft += Number(option.rate_per_sqft ?? 0);
    tearOffPerSqft += Number(option.tear_off_per_sqft ?? 0);
    multiplier *= Number(option.multiplier ?? 1);
    flatFees += Number(option.flat_fee ?? 0);
  }

  if (!Number.isFinite(ratePerSqft) || ratePerSqft <= 0) {
    throw new AnswerValidationError({ pricing: "The selected answers do not contain a valid material rate." });
  }

  const wasteFactor = Number(config.modifiers.waste_factor);
  const permitFee = Number(config.modifiers.permit_flat_fee);
  const spread = Number(config.modifiers.range_spread_pct) / 100;
  const baseMaterialCost = area * ratePerSqft * (1 + wasteFactor);
  const tearOffCost = area * tearOffPerSqft;
  const adjustedSubtotal = (baseMaterialCost + tearOffCost) * multiplier;
  const midpoint = adjustedSubtotal + permitFee + flatFees;

  if (![wasteFactor, permitFee, spread, midpoint].every(Number.isFinite) || midpoint <= 0) {
    throw new Error("The active pricing configuration cannot produce a valid estimate.");
  }

  return {
    answers,
    estimate_low: Math.round(midpoint * (1 - spread)),
    estimate_high: Math.round(midpoint * (1 + spread)),
    breakdown: { area, ratePerSqft, wasteFactor, tearOffPerSqft, multiplier, permitFee, flatFees, midpoint },
  };
}
