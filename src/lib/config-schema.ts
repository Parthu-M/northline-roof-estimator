import { z } from "zod";

const cleanText = z.string().trim().min(1).max(240);
const optionalMoney = z.number().finite().min(0).max(10_000).optional();

export const optionSchema = z.object({
  value: z.string().trim().regex(/^[a-z0-9][a-z0-9_-]*$/).max(60),
  label: cleanText,
  rate_per_sqft: optionalMoney,
  multiplier: z.number().finite().min(0.1).max(10).optional(),
  tear_off_per_sqft: optionalMoney,
  flat_fee: optionalMoney,
});

export const questionSchema = z
  .object({
    key: z.string().trim().regex(/^[a-z][a-z0-9_]*$/).max(60),
    label: cleanText,
    type: z.enum(["number", "select"]),
    unit: z.string().trim().max(30).optional(),
    required: z.boolean(),
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),
    active: z.boolean(),
    order: z.number().int().min(0).max(1_000),
    locked: z.boolean().optional(),
    locked_reason: z.string().trim().max(240).optional(),
    pricing_role: z.enum(["area", "adjustment", "none"]).optional(),
    default_value: z.union([z.string(), z.number()]).optional(),
    options: z.array(optionSchema).max(30).optional(),
  })
  .superRefine((question, context) => {
    if (question.type === "number" && question.min !== undefined && question.max !== undefined && question.min > question.max) {
      context.addIssue({ code: "custom", message: "Minimum cannot exceed maximum." });
    }
    if (question.type === "select") {
      if (!question.options?.length) context.addIssue({ code: "custom", message: "Select questions need at least one option." });
      const values = question.options?.map((option) => option.value) ?? [];
      if (new Set(values).size !== values.length) context.addIssue({ code: "custom", message: "Option values must be unique." });
      if (question.default_value !== undefined && !values.includes(String(question.default_value))) {
        context.addIssue({ code: "custom", message: "Default value must match an option." });
      }
    }
  });

export const editableConfigSchema = z
  .object({
    base_version: z.number().int().min(1),
    business: z.object({
      name: cleanText,
      region: cleanText,
      currency: z.string().trim().regex(/^[A-Z]{3}$/),
      phone: cleanText,
      webhook_url: z.union([z.literal(""), z.string().url().max(500)]).optional(),
    }),
    estimator_copy: z.object({
      eyebrow: cleanText,
      headline: z.string().trim().min(1).max(160),
      intro: z.string().trim().min(1).max(500),
      contact_heading: cleanText,
      contact_intro: z.string().trim().min(1).max(500),
      result_heading: cleanText,
      result_intro: z.string().trim().min(1).max(500),
      disclaimer: z.string().trim().min(1).max(500),
      start_over_label: cleanText,
      next_label: cleanText,
      back_label: cleanText,
      submit_label: cleanText,
    }),
    contact_fields: z.array(
      z.object({
        key: z.enum(["name", "phone", "email"]),
        label: cleanText,
        type: z.enum(["text", "tel", "email"]),
        autocomplete: cleanText,
        required: z.boolean(),
        order: z.number().int().min(0),
      }),
    ).length(3),
    questions: z.array(questionSchema).min(1).max(50),
    modifiers: z.object({
      waste_factor: z.number().finite().min(0).max(1),
      permit_flat_fee: z.number().finite().min(0).max(100_000),
      range_spread_pct: z.number().finite().min(0).max(100),
    }),
  })
  .superRefine((config, context) => {
    const keys = config.questions.map((question) => question.key);
    if (new Set(keys).size !== keys.length) context.addIssue({ code: "custom", message: "Question keys must be unique." });
    const areaQuestions = config.questions.filter((question) => question.pricing_role === "area");
    if (areaQuestions.length !== 1 || areaQuestions[0].type !== "number" || !areaQuestions[0].active) {
      context.addIssue({ code: "custom", message: "Exactly one active number question must supply the pricing area." });
    }
    const hasMaterialRate = config.questions.some((question) =>
      question.options?.some((option) => (option.rate_per_sqft ?? 0) > 0),
    );
    if (!hasMaterialRate) context.addIssue({ code: "custom", message: "At least one option must have a positive rate per square foot." });
  });

export type EditableConfigInput = z.infer<typeof editableConfigSchema>;
