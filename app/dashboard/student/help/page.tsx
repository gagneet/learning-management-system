// @featuretrace:help-request — Student's Request Help page (template F): ask during a live session; ages 5–8 get one big button and pictures.
// Layer: frontend
// Data flow: auth() → studentContext (tier) + own HelpRequests + own LIVE enrolment (current plan item) → StudentHelpClient (centre-scoped)
// R2-9: helpOpen = a request still open in the live session; the button then says the tutor knows (helpOpenText by band).
// Related: app/dashboard/student/help/StudentHelpClient.tsx, lib/student-pages.ts (HELP_PICTURES), lib/tutoring/workspace.ts (currentPlanItem)
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { studentContext } from "@/lib/student-context";
import { currentPlanItem } from "@/lib/tutoring/workspace";
import { relativeDay, timeText } from "@/lib/student-home";
import { OPEN_HELP_STATUSES } from "@/lib/help-requests";
import StudentHelpClient from "./StudentHelpClient";

export default async function StudentHelpPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const [ctx, helpRequests, liveEnrollment] = await Promise.all([
    studentContext(user),
    prisma.helpRequest.findMany({
      where: { studentId: user.id },
      select: {
        id: true, message: true, status: true, responseText: true, createdAt: true,
        session: { select: { id: true, title: true } },
        exercise: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    // Help requests are tied to a live session the student is enrolled in.
    prisma.studentSessionEnrollment.findFirst({
      where: { studentId: user.id, centreId: user.centerId ?? undefined, session: { status: "LIVE" } },
      select: {
        id: true,
        sessionId: true,
        session: { select: { title: true } },
        planItems: { select: { order: true, status: true, title: true, exerciseId: true, exercise: { select: { title: true, isActive: true } } } },
      },
      orderBy: { session: { startTime: "desc" } },
    }),
  ]);

  const now = liveEnrollment ? currentPlanItem(liveEnrollment.planItems) : null;
  const usable = now?.exercise?.isActive ? now : null;

  return (
    <StudentHelpClient
      tier={ctx.tier}
      helpOpen={!!liveEnrollment && helpRequests.some((r) => r.session.id === liveEnrollment.sessionId && (OPEN_HELP_STATUSES as readonly string[]).includes(r.status))}
      helpRequests={helpRequests.map(({ createdAt, ...r }) => ({
        ...r,
        whenText: `${relativeDay(createdAt, new Date(), ctx.tz)} · ${timeText(createdAt, ctx.tz)}`.replace(/^./, (c) => c.toUpperCase()),
      }))}
      liveEnrollment={
        liveEnrollment
          ? {
              id: liveEnrollment.id,
              sessionTitle: liveEnrollment.session.title,
              workingOn: now ? (now.exercise?.title ?? now.title) : null,
              exerciseId: usable?.exerciseId ?? null,
            }
          : null
      }
    />
  );
}
