import { jwtVerify, SignJWT } from "jose";
import { env } from "@/lib/env";

export const SESSION_COOKIE = "northline_owner_session";

function secret() {
  return new TextEncoder().encode(env().JWT_SECRET);
}

export async function createSessionToken(username: string) {
  return new SignJWT({ role: "owner" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(username)
    .setIssuedAt()
    .setExpirationTime("8h")
    .setAudience("northline-owner")
    .sign(secret());
}

export async function verifySessionToken(token?: string) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: "northline-owner" });
    if (payload.role !== "owner" || !payload.sub) return null;
    return { username: payload.sub };
  } catch {
    return null;
  }
}

export async function createEstimateFlowToken(configVersion: number) {
  return new SignJWT({ config_version: configVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .setAudience("northline-estimator")
    .sign(secret());
}

export async function verifyEstimateFlowToken(token: string, configVersion: number) {
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: "northline-estimator" });
    return payload.config_version === configVersion;
  } catch {
    return false;
  }
}
