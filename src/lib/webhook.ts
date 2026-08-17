import { isIP } from "node:net";

function isBlockedHost(hostname: string) {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host === "0.0.0.0") return true;
  const ipVersion = isIP(host);
  if (!ipVersion) return false;
  if (ipVersion === 4) {
    const [a, b] = host.split(".").map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
  }
  return host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80");
}

export async function deliverLeadWebhook(url: string | undefined, payload: unknown) {
  if (!url) return "not_configured" as const;
  try {
    const target = new URL(url);
    if (!["http:", "https:"].includes(target.protocol) || isBlockedHost(target.hostname)) return "failed" as const;
    const response = await fetch(target, {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": "NorthlineEstimator/1.0" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3_000),
    });
    return response.ok ? ("delivered" as const) : ("failed" as const);
  } catch {
    return "failed" as const;
  }
}
