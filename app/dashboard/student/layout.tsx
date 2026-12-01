// @featuretrace:tutoring-presence — Student area layout: mounts the presence reporter while the student is in a LIVE session.
// @featuretrace:young-band — sets data-band (D4, server-derived from date of birth) for every student page.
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
import { studentBand } from "@/lib/student-band";

const MIN = 60_000;

export default async function StudentLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  const student = session?.user.role === "STUDENT" ? session.user : null;
  const [live, me, jar] = student
    ? await Promise.all([
        prisma.studentSessionEnrollment.findFirst({
          where: { studentId: student.id, centreId: student.centerId, session: { status: "LIVE" } },
          select: { id: true, sessionId: true },
          orderBy: { session: { startTime: "desc" } },
        }),
        prisma.user.findUnique({ where: { id: student.id }, select: { dateOfBirth: true } }),
        cookies(),
      ])
    : [null, null, null];
  const centreDevice = jar?.get(CENTRE_DEVICE_COOKIE)?.value === "1";
  return (
    <div data-band={studentBand(me?.dateOfBirth)} className="contents">
      {live && <PresenceReporter sessionId={live.sessionId} enrollmentId={live.id} />}
      {student && centreDevice && (
        <IdleSignOut name={student.name ?? ""} idleMs={live ? 12 * MIN : 4 * MIN} warnMs={live ? MIN : MIN / 2} />
      )}
      {children}
    </div>
  );
}
