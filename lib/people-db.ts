// @featuretrace:people — R2-5a: shared request handling for the family routes: who may call, the body, "today" in the centre.
// Layer: service
// Data flow: request + session → familyRequest (role check, preventCentreIdInjection, centre "today") → route (centre-scoped)
// Related: lib/people.ts, app/api/v1/families/route.ts, app/api/v1/families/[id]/students/route.ts, app/api/v1/people/[id]/route.ts
// Tests: tests/api/people.test.ts
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import type { Session } from "next-auth";
import { auth } from "@/lib/auth";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { dayKey } from "@/lib/student-home";
import { FAMILY_MANAGERS } from "@/lib/people";
import type { Role } from "@prisma/client";

export interface FamilyRequest {
  user: Session["user"] & { role: Role };
  body: Record<string, unknown>;
  /** The centre's today, "YYYY-MM-DD". */
  todayKey: string;
}

const fail = (error: string, status: number) => ({ res: NextResponse.json({ error }, { status }) });

/** 401 / 403 / 400, or the caller, the JSON body (no centre in it) and the centre's today. */
export async function familyRequest(request: Request, managers: readonly Role[] = FAMILY_MANAGERS): Promise<{ ok: FamilyRequest } | { res: NextResponse }> {
  const session = await auth();
  if (!session?.user) return fail("Unauthorized", 401);
  const role = session.user.role as Role;
  if (!managers.includes(role)) return fail(managers.includes("CENTER_SUPERVISOR") ? "Only a centre admin or supervisor can do this." : "Only a centre admin can do this.", 403);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("Invalid request.", 400);
  try {
    preventCentreIdInjection(body);
  } catch {
    return fail("The centre comes from your sign-in, not the request.", 400);
  }
  const todayKey = dayKey(new Date(), await centreTimezone(session.user.centerId));
  return { ok: { user: { ...session.user, role }, body: body as Record<string, unknown>, todayKey } };
}

/**
 * A password nobody knows: staff never type or see one (R2-5 acceptance). The person signs in once R2-5c's invitation
 * link lets them set their own.
 */
export const unusablePassword = (): Promise<string> => bcrypt.hash(randomBytes(32).toString("base64url"), 10);
