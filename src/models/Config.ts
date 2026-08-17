import mongoose, { Schema } from "mongoose";

const optionSchema = new Schema(
  {
    value: { type: String, required: true },
    label: { type: String, required: true },
    rate_per_sqft: Number,
    multiplier: Number,
    tear_off_per_sqft: Number,
    flat_fee: Number,
  },
  { _id: false },
);

const questionSchema = new Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    type: { type: String, enum: ["number", "select"], required: true },
    unit: String,
    required: { type: Boolean, default: true },
    min: Number,
    max: Number,
    active: { type: Boolean, default: true },
    order: { type: Number, required: true },
    locked: Boolean,
    locked_reason: String,
    pricing_role: { type: String, enum: ["area", "adjustment", "none"], default: "none" },
    default_value: Schema.Types.Mixed,
    options: [optionSchema],
  },
  { _id: false },
);

const contactFieldSchema = new Schema(
  {
    key: { type: String, enum: ["name", "phone", "email"], required: true },
    label: { type: String, required: true },
    type: { type: String, enum: ["text", "tel", "email"], required: true },
    autocomplete: { type: String, required: true },
    required: { type: Boolean, default: true },
    order: { type: Number, required: true },
  },
  { _id: false },
);

const configSchema = new Schema(
  {
    config_version: { type: Number, required: true, unique: true, index: true },
    business: {
      name: { type: String, required: true },
      region: { type: String, required: true },
      currency: { type: String, required: true },
      phone: { type: String, required: true },
      webhook_url: String,
    },
    estimator_copy: {
      eyebrow: { type: String, required: true },
      headline: { type: String, required: true },
      intro: { type: String, required: true },
      contact_heading: { type: String, required: true },
      contact_intro: { type: String, required: true },
      result_heading: { type: String, required: true },
      result_intro: { type: String, required: true },
      disclaimer: { type: String, required: true },
      start_over_label: { type: String, required: true },
      next_label: { type: String, required: true },
      back_label: { type: String, required: true },
      submit_label: { type: String, required: true },
    },
    contact_fields: [contactFieldSchema],
    questions: [questionSchema],
    modifiers: {
      waste_factor: { type: Number, required: true },
      permit_flat_fee: { type: Number, required: true },
      range_spread_pct: { type: Number, required: true },
    },
    changed_by: { type: String, required: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: false }, versionKey: false },
);

export const ConfigModel = mongoose.models.Config ?? mongoose.model("Config", configSchema);

const stateSchema = new Schema(
  {
    _id: { type: String, default: "global" },
    active_version: { type: Number, required: true },
  },
  { versionKey: false },
);

export const ConfigStateModel =
  mongoose.models.ConfigState ?? mongoose.model("ConfigState", stateSchema);
