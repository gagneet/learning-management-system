// @featuretrace:student-pages — Who the signed-in student is for page layout: age tier (from date of birth) and the centre's zone.
// Layer: service
// Data flow: page → studentContext(user) → User.dateOfBirth (server only) + Center.timezone → { tier, audience, tz }
// Related: lib/student-band.ts (studentTier), lib/academic/route-helpers.ts (centreTimezone), lib/student-pages.ts
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { studentTier, type StudentTier } from "@/lib/student-band";

export interface StudentContext {
  tier: StudentTier;
  /** PageBody / template audience: ages 5–8 get the young padding and title. */
  audience: "young" | "student";
  tz: string;
}

export const audienceFor = (tier: StudentTier): StudentContext["audience"] => (tier === "tier1" ? "young" : "student");

export async function studentContext(user: { id: string; centerId: string | null | undefined }, now: Date = new Date()): Promise<StudentContext> {
  const [me, tz] = await Promise.all([
    prisma.user.findUnique({ where: { id: user.id }, select: { dateOfBirth: true } }),
    centreTimezone(user.centerId),
  ]);
  const tier = studentTier(me?.dateOfBirth, now, tz);
  return { tier, audience: audienceFor(tier), tz };
}
