// @featuretrace:tutoring-presence — Student area layout: mounts the presence reporter while the student is in a LIVE session.
// @featuretrace:young-band — sets data-band (D4, server-derived from date of birth) for every student page.
// @featuretrace:user-guides — GD-3: mounts the first-visit tour (Home only, never while a session is LIVE).
// @featuretrace:idle-signout — mounts IdleSignOut only for students on a staff-marked centre device (D6).
// Layer: frontend
// Data flow: auth() → prisma.studentSessionEnrollment (own, LIVE) → PresenceReporter (centre-scoped)
// Related: components/tutoring/PresenceReporter.tsx
//          lib/tutoring/presence.ts
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PresenceReporter from "@/components/tutoring/PresenceReporter";
import IdleSignOut from "@/components/IdleSignOut";
import { CENTRE_DEVICE_COOKIE } from "@/lib/centre-device";
import { studentBand, studentTier } from "@/lib/student-band";
import GuidedTour from "@/components/guides/GuidedTour";
import { tourFor, tourSeen } from "@/lib/tours";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { DEFAULT_TIMEZONE } from "@/lib/academic/timezone";

const MIN = 60_000;

export default async function StudentLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  const student = session?.user.role === "STUDENT" ? session.user : null;
  const [live, me, jar, tz] = student
    ? await Promise.all([
        prisma.studentSessionEnrollment.findFirst({
          where: { studentId: student.id, centreId: student.centerId, session: { status: "LIVE" } },
          select: { id: true, sessionId: true },
          orderBy: { session: { startTime: "desc" } },
        }),
        prisma.user.findUnique({ where: { id: student.id }, select: { dateOfBirth: true, accessibilitySettings: true } }),
        cookies(),
        centreTimezone(student.centerId),
      ])
    : [null, null, null, DEFAULT_TIMEZONE];
  const centreDevice = jar?.get(CENTRE_DEVICE_COOKIE)?.value === "1";
  const now = new Date();
  const tier = studentTier(me?.dateOfBirth, now, tz);
  return (
    <div data-band={studentBand(me?.dateOfBirth, now, tz)} className="contents">
      {live && <PresenceReporter sessionId={live.sessionId} enrollmentId={live.id} />}
      {student && centreDevice && (
        <IdleSignOut name={student.name ?? ""} idleMs={live ? 12 * MIN : 4 * MIN} warnMs={live ? MIN : MIN / 2} />
      )}
      {student && (
        <GuidedTour
          role="STUDENT"
          stops={tourFor("STUDENT", tier) ?? []}
          userId={student.id}
          seen={tourSeen(me?.accessibilitySettings)}
          live={!!live}
          home="/dashboard/student"
          look={tier === "tier1" ? "young" : tier === "tier3" ? "teen" : "plain"}
        />
      )}
      {children}
    </div>
  );
}
