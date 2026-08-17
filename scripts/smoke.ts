/* eslint-disable @typescript-eslint/no-explicit-any */
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local", quiet: true });

const baseUrl = process.env.SMOKE_BASE_URL ?? "http://127.0.0.1:3000";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

async function json<T>(path: string, init?: RequestInit) {
  const response = await fetch(`${baseUrl}${path}`, init);
  const body = await response.json() as T & { error?: string };
  return { response, body };
}

const health = await json<{ status: string; database: string }>("/api/health");
assert(health.response.ok && health.body.database === "connected", "Health check did not reach MongoDB.");

const beforeConfig = await json<Record<string, unknown> & { config_version: number; flow_token: string }>("/api/config");
assert(beforeConfig.response.ok, "Public configuration did not load.");
const serializedPublic = JSON.stringify(beforeConfig.body);
for (const secretField of ["rate_per_sqft", "tear_off_per_sqft", "multiplier", "permit_flat_fee", "webhook_url"]) {
  assert(!serializedPublic.includes(secretField), `Public configuration leaked ${secretField}.`);
}

const unauthorized = await json("/api/admin/config");
assert(unauthorized.response.status === 401, "Admin API was accessible without a session.");

const login = await json<{ ok: boolean }>("/api/auth/login", {
  method: "POST",
  headers: { "content-type": "application/json", origin: baseUrl },
  body: JSON.stringify({ username: process.env.ADMIN_USERNAME, password: process.env.ADMIN_PASSWORD }),
});
assert(login.response.ok, `Owner login failed: ${login.body.error ?? "unknown error"}`);
const cookie = login.response.headers.get("set-cookie")?.split(";", 1)[0];
assert(cookie, "Owner login did not set a session cookie.");

const headers = { cookie, origin: baseUrl };
const adminConfig = await json<any>("/api/admin/config", { headers });
assert(adminConfig.response.ok, "Authenticated configuration did not load.");

const estimateAnswers = { roof_area: 2100, material: "asphalt_arch", pitch: "medium", layers: "1", stories: "2" };
async function estimate(config: { config_version: number; flow_token: string }, email: string) {
  return json<{ estimate_low: number; estimate_high: number }>("/api/estimate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      config_version: config.config_version,
      flow_token: config.flow_token,
      name: "Smoke Test",
      phone: "+1-614-555-0101",
      email,
      answers: estimateAnswers,
    }),
  });
}

const oldEstimate = await estimate(beforeConfig.body, "smoke-old@example.com");
assert(oldEstimate.response.status === 201, `Initial estimate failed: ${oldEstimate.body.error ?? "unknown error"}`);

function updatePayload(config: any) {
  return {
    base_version: config.config_version,
    business: config.business,
    estimator_copy: config.estimator_copy,
    contact_fields: config.contact_fields,
    questions: config.questions,
    modifiers: config.modifiers,
  };
}

const material = adminConfig.body.questions.find((question: any) => question.key === "material");
const architectural = material.options.find((option: any) => option.value === "asphalt_arch");
const originalRate = architectural.rate_per_sqft;
architectural.rate_per_sqft = 7;

const changed = await json<any>("/api/admin/config", {
  method: "PUT",
  headers: { ...headers, "content-type": "application/json" },
  body: JSON.stringify(updatePayload(adminConfig.body)),
});
assert(changed.response.ok, `Rate update failed: ${changed.body.error ?? "unknown error"}`);
assert(changed.body.config_version === adminConfig.body.config_version + 1, "Config version did not increment.");

const afterConfig = await json<any>("/api/config");
const newEstimate = await estimate(afterConfig.body, "smoke-new@example.com");
assert(newEstimate.response.status === 201, "Estimate with the updated configuration failed.");
assert(newEstimate.body.estimate_low > oldEstimate.body.estimate_low, "The public estimate did not reflect the $7.00 rate.");

const midFlowEstimate = await estimate(beforeConfig.body, "smoke-mid-flow@example.com");
assert(midFlowEstimate.response.status === 201, "A homeowner's pre-edit session broke after the owner save.");
assert(midFlowEstimate.body.estimate_low === oldEstimate.body.estimate_low, "The pre-edit session did not keep its immutable configuration.");

const leads = await json<any[]>("/api/admin/leads", { headers });
assert(leads.response.ok && leads.body.length >= 6, "Submitted estimates were not persisted as leads.");

const changedMaterial = changed.body.questions.find((question: any) => question.key === "material");
changedMaterial.options.find((option: any) => option.value === "asphalt_arch").rate_per_sqft = originalRate;
const restored = await json<any>("/api/admin/config", {
  method: "PUT",
  headers: { ...headers, "content-type": "application/json" },
  body: JSON.stringify(updatePayload(changed.body)),
});
assert(restored.response.ok, "The smoke test could not restore the original material rate.");

const csv = await fetch(`${baseUrl}/api/admin/leads/export`, { headers });
assert(csv.ok && (await csv.text()).includes("Smoke Test"), "CSV export did not include newly captured leads.");

console.log(JSON.stringify({
  status: "passed",
  initial_version: beforeConfig.body.config_version,
  changed_version: changed.body.config_version,
  restored_version: restored.body.config_version,
  old_estimate_low: oldEstimate.body.estimate_low,
  updated_estimate_low: newEstimate.body.estimate_low,
  persisted_leads: leads.body.length,
}, null, 2));
