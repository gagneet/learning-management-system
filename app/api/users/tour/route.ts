// @featuretrace:user-guides — GD-3: Skip or Finish marks the signed-in parent's or student's own tour as seen.
// Layer: router
// Data flow: auth() session (own user only; no body) → User.accessibilitySettings.tourSeenAt (global)
// Related: lib/tours.ts
//          components/guides/GuidedTour.tsx
// Tests: tests/api/guided-tour.test.ts
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { tourFor, withTourSeen } from "@/lib/tours";

/** POST /api/users/tour: own preference (like the theme), so not audited. */
export async function POST() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!tourFor(session.user.role)) return NextResponse.json({ error: "No tour for this role" }, { status: 403 });
  const me = await prisma.user.findUnique({ where: { id: session.user.id }, select: { accessibilitySettings: true } });
  await prisma.user.update({
    where: { id: session.user.id },
    data: { accessibilitySettings: withTourSeen(me?.accessibilitySettings, new Date()) as Prisma.InputJsonObject },
  });
  return NextResponse.json({ ok: true });
}
