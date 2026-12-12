// @featuretrace:help-request — Student's own help request (template C): status timeline (Waiting → On the way → Being helped → Helped) and the tutor's reply.
// Layer: frontend
// Data flow: auth() → HelpRequest (own, centre-scoped) + AuditEvent (UPDATE rows) → helpTimeline / helpActions → HelpRequestActions (Cancel)
// Related: lib/help-requests.ts, components/help/HelpRequestActions.tsx,
//          components/help/HelpQueue.tsx (the staff version: the queue with the request selected)
// Tests: tests/help-requests.spec.ts
import { notFound, redirect } from "next/navigation";
import { Check, Circle, Hand } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { HELP_STATUS_LABEL, helpActions, helpTimeline } from "@/lib/help-requests";
import { studentContext } from "@/lib/student-context";
import { relativeDay, timeText } from "@/lib/student-home";
import { PageBody, RecordHeader } from "@/components/templates";
import { Chip } from "@/components/ui/Chip";
import HelpRequestActions from "@/components/help/HelpRequestActions";

const CARD = "flex flex-col gap-3 rounded-card-student border border-line bg-white px-6 py-5 dark:border-gray-700 dark:bg-gray-800";
const H2 = "text-[17px] font-semibold text-ink dark:text-white";

export default async function StudentHelpRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const { id } = await params;
  const req = await prisma.helpRequest.findUnique({
    where: { id },
    include: {
      student: { select: { name: true } },
      session: { select: { title: true } },
      exercise: { select: { title: true } },
    },
  });
  if (!req || req.centreId !== user.centerId) notFound();
  // Another student's request: back to their own list (ids aren't confirmable).
  if (req.studentId !== user.id) redirect("/dashboard/student/help");

  const [events, ctx] = await Promise.all([
    prisma.auditEvent.findMany({
      where: { resourceType: "HelpRequest", resourceId: id, action: "UPDATE" },
      select: { userName: true, createdAt: true, afterState: true },
      orderBy: { createdAt: "asc" },
    }),
    studentContext(user),
  ]);
  const now = new Date();
  const when = (d: Date) => `${relativeDay(d, now, ctx.tz)} · ${timeText(d, ctx.tz)}`.replace(/^./, (c) => c.toUpperCase());
  const steps = helpTimeline(req, events);
  const actions = helpActions(req.status, user.role);

  return (
    <PageBody audience={ctx.audience}>
      <RecordHeader
        name="Your help request"
        icon={<Hand className="h-6 w-6" />}
        meta={`${req.session.title} · asked ${when(req.createdAt).toLowerCase()}`}
        chips={<Chip bg="#F0F9F8" ink="#0E4F56">{HELP_STATUS_LABEL[req.status]}</Chip>}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="asked-title" className={CARD}>
            <h2 id="asked-title" className={H2}>What you asked</h2>
            <p className="whitespace-pre-wrap font-read text-lg text-ink dark:text-gray-100">
              {req.message || <span className="text-ink-2 dark:text-gray-300">No message. You just asked for help.</span>}
            </p>
            {req.exercise && <p className="text-[13px] text-ink-2 dark:text-gray-300">Exercise: {req.exercise.title}</p>}
          </section>

          <section aria-labelledby="reply-title" className={CARD}>
            <h2 id="reply-title" className={H2}>Your tutor replied</h2>
            {req.responseText ? (
              <p className="whitespace-pre-wrap rounded-xl bg-[#F0F9F8] px-4 py-3 font-read text-lg text-[#0E4F56] dark:bg-teal-900/30 dark:text-teal-100">{req.responseText}</p>
            ) : (
              <p className="font-read text-[17px] text-ink-2 dark:text-gray-300">No reply yet. Your tutor may just come over.</p>
            )}
          </section>

          {actions.length > 0 && (
            <section aria-labelledby="actions-title" className={CARD}>
              <h2 id="actions-title" className={H2}>Don&apos;t need help any more?</h2>
              <HelpRequestActions id={req.id} actions={actions} canReply={false} />
            </section>
          )}
        </div>

        <section aria-labelledby="timeline" className={CARD}>
          <h2 id="timeline" className={H2}>Timeline</h2>
          <ol aria-labelledby="timeline" className="flex flex-col">
            {steps.map((s, i) => {
              const reached = s.at !== null;
              return (
                <li key={s.status} className="relative grid grid-cols-[32px_minmax(0,1fr)] gap-3 pb-5 last:pb-0">
                  {i < steps.length - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-32px)] w-0.5 bg-line dark:bg-gray-600" aria-hidden="true" />}
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${reached ? "bg-role-student text-white" : "border-2 border-line bg-white text-ink-3 dark:border-gray-600 dark:bg-gray-800"}`}
                    aria-hidden="true"
                  >
                    {reached ? <Check className="h-4 w-4" /> : <Circle className="h-3 w-3" />}
                  </span>
                  <span className="flex flex-col">
                    <span className={`font-semibold ${reached ? "text-ink dark:text-white" : "text-ink-2 dark:text-gray-300"}`}>
                      {s.status === "PENDING" ? "Asked for help" : HELP_STATUS_LABEL[s.status]}
                    </span>
                    <span className="text-[13px] text-ink-2 dark:text-gray-300">
                      {s.at ? (
                        <>
                          <time dateTime={s.at.toISOString()}>{when(s.at)}</time>
                          {s.by && s.status !== "PENDING" && ` · ${s.by}`}
                        </>
                      ) : (
                        "Not yet"
                      )}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </PageBody>
  );
}
