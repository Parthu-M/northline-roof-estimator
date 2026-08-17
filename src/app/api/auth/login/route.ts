import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { credentialsAreValid, requestHasTrustedOrigin } from "@/lib/auth";
import { errorMessage } from "@/lib/api-response";
import { createSessionToken, SESSION_COOKIE } from "@/lib/session-token";

export const runtime = "nodejs";

const loginSchema = z.object({ username: z.string().min(1).max(100), password: z.string().min(1).max(200) });
const attempts = new Map<string, { count: number; resetAt: number }>();

export async function POST(request: NextRequest) {
  try {
    if (!requestHasTrustedOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
    const now = Date.now();
    const rate = attempts.get(ip);
    if (rate && rate.resetAt > now && rate.count >= 8) {
      return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
    }
    const input = loginSchema.parse(await request.json());
    if (!credentialsAreValid(input.username, input.password)) {
      attempts.set(ip, { count: rate?.resetAt && rate.resetAt > now ? rate.count + 1 : 1, resetAt: now + 10 * 60_000 });
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }
    attempts.delete(ip);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, await createSessionToken(input.username), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 8 * 60 * 60,
    });
    return response;
  } catch (error) {
    const response = errorMessage(error);
    return NextResponse.json(response.body, { status: response.status });
  }
}
