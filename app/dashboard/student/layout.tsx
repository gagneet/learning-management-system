// @featuretrace:tutoring-presence — Student area layout: mounts the presence reporter while the student is in a LIVE session.
// Layer: frontend
// Data flow: auth() → prisma.studentSessionEnrollment (own, LIVE) → PresenceReporter (centre-scoped)
// Related: components/tutoring/PresenceReporter.tsx
//          lib/tutoring/presence.ts
import type { ReactNode } from "react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PresenceReporter from "@/components/tutoring/PresenceReporter";

export default async function StudentLayout({ children }: { children: ReactNode }) {
  const session = await auth();
  const live =
    session?.user.role === "STUDENT"
      ? await prisma.studentSessionEnrollment.findFirst({
          where: { studentId: session.user.id, centreId: session.user.centerId, session: { status: "LIVE" } },
          select: { id: true, sessionId: true },
          orderBy: { session: { startTime: "desc" } },
        })
      : null;
  return (
    <>
      {live && <PresenceReporter sessionId={live.sessionId} enrollmentId={live.id} />}
      {children}
    </>
  );
}
