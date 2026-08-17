import { NextRequest, NextResponse } from "next/server";
import { requestHasTrustedOrigin } from "@/lib/auth";
import { SESSION_COOKIE } from "@/lib/session-token";

export async function POST(request: NextRequest) {
  if (!requestHasTrustedOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, expires: new Date(0), path: "/", sameSite: "strict" });
  return response;
}
