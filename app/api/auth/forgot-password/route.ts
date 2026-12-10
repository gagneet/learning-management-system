// @featuretrace:forgot-password — OPS-11: POST { email } (no sign-in). 404 while email is off; otherwise the same 200 answer for
// every address, with all lookups, limits and sending done after the response (no account enumeration, by content or timing).
// Layer: router
// Data flow: POST → forgotPasswordEnabled → resetAddress → 200 FORGOT_SENT → after(issuePasswordReset) (global)
// Related: lib/password-reset.ts, app/forgot-password/ForgotForm.tsx
// Tests: tests/api/forgot-password.test.ts
import { NextResponse, after } from "next/server";
import { clientIp } from "@/lib/request-ip";
import { FORGOT_SENT, forgotPasswordEnabled, issuePasswordReset, resetAddress } from "@/lib/password-reset";

export async function POST(request: Request) {
  if (!forgotPasswordEnabled()) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = resetAddress(body?.email);
  if (email) {
    const ip = clientIp(request);
    const origin = process.env.NEXTAUTH_URL as string; // set: forgotPasswordEnabled checks it; never the Host header
    after(() => issuePasswordReset(email, ip, origin).catch((error: unknown) => console.error("forgot-password failed:", error instanceof Error ? error.message : error)));
  }
  return NextResponse.json({ message: FORGOT_SENT });
}
