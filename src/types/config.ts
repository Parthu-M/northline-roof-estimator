export type PricingRole = "area" | "adjustment" | "none";

export type ConfigOption = {
  value: string;
  label: string;
  rate_per_sqft?: number;
  multiplier?: number;
  tear_off_per_sqft?: number;
  flat_fee?: number;
};

export type ConfigQuestion = {
  key: string;
  label: string;
  type: "number" | "select";
  unit?: string;
  required: boolean;
  min?: number;
  max?: number;
  active: boolean;
  order: number;
  locked?: boolean;
  locked_reason?: string;
  pricing_role?: PricingRole;
  default_value?: string | number;
  options?: ConfigOption[];
};

export type ContactField = {
  key: "name" | "phone" | "email";
  label: string;
  type: "text" | "tel" | "email";
  autocomplete: string;
  required: boolean;
  order: number;
};

export type EstimatorCopy = {
  eyebrow: string;
  headline: string;
  intro: string;
  contact_heading: string;
  contact_intro: string;
  result_heading: string;
  result_intro: string;
  disclaimer: string;
  start_over_label: string;
  next_label: string;
  back_label: string;
  submit_label: string;
};

export type BusinessConfig = {
  name: string;
  region: string;
  currency: string;
  phone: string;
  webhook_url?: string;
};

export type Modifiers = {
  waste_factor: number;
  permit_flat_fee: number;
  range_spread_pct: number;
};

export type AppConfig = {
  config_version: number;
  business: BusinessConfig;
  estimator_copy: EstimatorCopy;
  contact_fields: ContactField[];
  questions: ConfigQuestion[];
  modifiers: Modifiers;
  created_at?: string | Date;
  changed_by?: string;
};

export type PublicOption = Pick<ConfigOption, "value" | "label">;
export type PublicQuestion = Omit<
  ConfigQuestion,
  "pricing_role" | "default_value" | "locked" | "locked_reason" | "options"
> & { options?: PublicOption[] };

export type PublicConfig = Omit<AppConfig, "questions" | "modifiers" | "business"> & {
  business: Omit<BusinessConfig, "webhook_url">;
  questions: PublicQuestion[];
  flow_token?: string;
};
