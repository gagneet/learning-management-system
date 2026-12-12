// @featuretrace:request-cache — AUD-performance-7 (P-L4): rows that several parts of one server render read are read once.
// Layer: service
// Data flow: centreId → Center (timezone, settings) for centreTimezone, closeSettingsFor, supervisorMoneyFor, gamificationFor,
//            privacyFor, tutorsOwnOnlyFor (centre-scoped); userId → the signed-in student's own User row for the shell,
//            the student layout and Student Home (centre-scoped)
// Related: lib/academic/route-helpers.ts, lib/tutoring/close-settings.ts, lib/supervisor-money.ts, lib/auth.ts
// Tests: tests/api/request-cache.test.ts
import { cache } from "react";
import { prisma } from "@/lib/prisma";

// React's cache() memoises for one server render only. In route handlers, jobs and tests it is a pass-through,
// so a route that writes a setting and reads it back always sees the new value.

/** The centre's timezone and settings, read once per render. */
export const centreRow = cache((centreId: string) =>
  prisma.center.findUnique({ where: { id: centreId }, select: { timezone: true, settings: true } }),
);

/** The signed-in student's own User fields the shell, the student layout and Student Home need, read once per render. */
export const studentMe = cache((userId: string) =>
  prisma.user.findUnique({
    where: { id: userId },
    select: { dateOfBirth: true, avatar: true, name: true, accessibilitySettings: true },
  }),
);
