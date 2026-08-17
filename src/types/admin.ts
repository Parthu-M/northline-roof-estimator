export type LeadAnswer = { key: string; label: string; value: string | number; display_value: string };

export type Lead = {
  external_id: string;
  captured_at: string;
  config_version: number;
  name: string;
  phone: string;
  email: string;
  answers: Record<string, string | number>;
  answer_snapshot: LeadAnswer[];
  estimate_low: number;
  estimate_high: number;
  webhook_status: "not_configured" | "delivered" | "failed";
};

export type ConfigHistoryItem = {
  config_version: number;
  created_at: string;
  changed_by: string;
  active: boolean;
};
