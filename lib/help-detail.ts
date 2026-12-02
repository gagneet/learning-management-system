// @featuretrace:help-request — Load one help request with its audit trail (who moved it, when). Callers check the centre.
// Layer: domain
// Data flow: id → HelpRequest (+ student, session, exercise) + AuditEvent UPDATE rows → detail page / help queue
// Related: components/help/HelpRequestDetailPage.tsx
//          components/help/HelpQueue.tsx
//          lib/help-requests.ts (helpTimeline, helpActions)
import { prisma } from "@/lib/prisma";

export async function loadHelpRequest(id: string) {
  const req = await prisma.helpRequest.findUnique({
    where: { id },
    include: {
      student: { select: { name: true } },
      session: { select: { id: true, title: true, startTime: true, tutorId: true, centreId: true } },
      exercise: { select: { title: true } },
    },
  });
  if (!req) return null;
  const events = await prisma.auditEvent.findMany({
    where: { resourceType: "HelpRequest", resourceId: id, action: "UPDATE" },
    select: { userName: true, createdAt: true, afterState: true },
    orderBy: { createdAt: "asc" },
  });
  return { req, events };
}

export type LoadedHelpRequest = NonNullable<Awaited<ReturnType<typeof loadHelpRequest>>>;
