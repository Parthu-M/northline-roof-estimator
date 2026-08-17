import mongoose, { Schema } from "mongoose";

const leadSchema = new Schema(
  {
    external_id: { type: String, required: true, unique: true, index: true },
    captured_at: { type: Date, required: true, index: true },
    config_version: { type: Number, required: true },
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    answers: { type: Map, of: Schema.Types.Mixed, required: true },
    answer_snapshot: [
      {
        _id: false,
        key: { type: String, required: true },
        label: { type: String, required: true },
        value: { type: Schema.Types.Mixed, required: true },
        display_value: { type: String, required: true },
      },
    ],
    estimate_low: { type: Number, required: true },
    estimate_high: { type: Number, required: true },
    webhook_status: { type: String, enum: ["not_configured", "delivered", "failed"], default: "not_configured" },
  },
  { versionKey: false },
);

export const LeadModel = mongoose.models.Lead ?? mongoose.model("Lead", leadSchema);
