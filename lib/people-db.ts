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
import { prisma } from "@/lib/prisma";
import { preventCentreIdInjection } from "@/lib/tenancy";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { dayKeyInZone } from "@/lib/academic/timezone";
import { FAMILY_MANAGERS } from "@/lib/people";
import type { Role } from "@prisma/client";

export interface FamilyRequest {
  user: Session["user"] & { role: Role };
  body: Record<string, unknown>;
  /** The centre's today, "YYYY-MM-DD". */
  todayKey: string;
  /** The centre's zone (centreTimezone()). */
  timeZone: string;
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
  const timeZone = await centreTimezone(session.user.centerId);
  return { ok: { user: { ...session.user, role }, body: body as Record<string, unknown>, todayKey: dayKeyInZone(new Date(), timeZone), timeZone } };
}

/**
 * A password nobody knows: staff never type or see one (R2-5 acceptance). The person signs in once R2-5c's invitation
 * link lets them set their own.
 */
export const unusablePassword = (): Promise<string> => bcrypt.hash(randomBytes(32).toString("base64url"), 10);

/**
 * A-M1: has the person chosen their own password? Set from a link (passwordChangedAt, OPS-11), or from an invitation
 * accepted before that field existed. Accounts made by staff start with an unusable password, so false = never signed in.
 * ponytail: seeded demo accounts have known passwords but count as "not set"; their passwords are public on /login anyway.
 */
export async function ownPasswordSet(person: { id: string; passwordChangedAt: Date | null }): Promise<boolean> {
  if (person.passwordChangedAt) return true;
  return Boolean(await prisma.invitation.findFirst({ where: { userId: person.id, usedAt: { not: null } }, select: { id: true } }));
}
