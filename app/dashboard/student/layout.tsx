// @featuretrace:tutoring-presence — Student area layout: mounts the presence reporter while the student is in a LIVE session.
// @featuretrace:young-band — sets data-band (D4, server-derived from date of birth) for every student page.
// @featuretrace:user-guides — GD-3: mounts the first-visit tour (Home only, never while a session is LIVE).
// @featuretrace:idle-signout — mounts IdleSignOut only for students on a staff-marked centre device (D6).
// @featuretrace:area-guards — guardArea("student") runs first, before the loading screen streams.
// Layer: frontend
// Data flow: guardArea("student") → prisma.studentSessionEnrollment (own, LIVE) → PresenceReporter (centre-scoped)
// Related: components/tutoring/PresenceReporter.tsx
//          lib/tutoring/presence.ts
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { guardArea } from "@/lib/area-guard";
import { prisma } from "@/lib/prisma";
import PresenceReporter from "@/components/tutoring/PresenceReporter";
import IdleSignOut from "@/components/IdleSignOut";
import { CENTRE_DEVICE_COOKIE } from "@/lib/centre-device";
import { studentBand, studentTier } from "@/lib/student-band";
import GuidedTour from "@/components/guides/GuidedTour";
import { tourFor, tourSeen } from "@/lib/tours";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { studentMe } from "@/lib/request-cache";

const MIN = 60_000;

export default async function StudentLayout({ children }: { children: ReactNode }) {
  const student = (await guardArea("student")).user;
  const [live, me, jar, tz] = await Promise.all([
    prisma.studentSessionEnrollment.findFirst({
      where: { studentId: student.id, centreId: student.centerId, session: { status: "LIVE" } },
      select: { id: true, sessionId: true },
      orderBy: { session: { startTime: "desc" } },
    }),
    studentMe(student.id),
    cookies(),
    centreTimezone(student.centerId),
  ]);
  const centreDevice = jar.get(CENTRE_DEVICE_COOKIE)?.value === "1";
  const now = new Date();
  const tier = studentTier(me?.dateOfBirth, now, tz);
  return (
    <div data-band={studentBand(me?.dateOfBirth, now, tz)} className="contents">
      {live && <PresenceReporter sessionId={live.sessionId} enrollmentId={live.id} />}
      {centreDevice && (
        <IdleSignOut name={student.name ?? ""} idleMs={live ? 12 * MIN : 4 * MIN} warnMs={live ? MIN : MIN / 2} />
      )}
      <GuidedTour
        role="STUDENT"
        stops={tourFor("STUDENT", tier) ?? []}
        userId={student.id}
        seen={tourSeen(me?.accessibilitySettings)}
        live={!!live}
        home="/dashboard/student"
        look={tier === "tier1" ? "young" : tier === "tier3" ? "teen" : "plain"}
      />
      {children}
    </div>
  );
}
