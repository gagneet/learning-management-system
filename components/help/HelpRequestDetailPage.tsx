// @featuretrace:help-request — One help request: who, where, what, its timeline, and the steps this viewer can take.
// Layer: frontend
// Data flow: auth() → HelpRequest + AuditEvent (UPDATE rows) → helpTimeline / helpActions → HelpRequestActions (centre-scoped)
// Related: lib/help-requests.ts, lib/help-detail.ts, components/help/HelpRequestActions.tsx,
//          app/dashboard/{tutor,supervisor}/help/[id]/page.tsx (students have their own: app/dashboard/student/help/[id]/page.tsx)
// Tests: tests/help-requests.spec.ts
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { loadHelpRequest } from "@/lib/help-detail";
import PageCrumb from "@/components/navigation/PageCrumb";
import { canRunConsole } from "@/lib/tutoring/console";
import { HELP_STAFF_ROLES, HELP_STATUS_LABEL, helpActions, helpDealtWith, helpTimeline } from "@/lib/help-requests";
import { Banner } from "@/components/ui/Banner";
import HelpRequestActions from "./HelpRequestActions";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";

const card = "rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800";

/**
 * Shared by the tutor, supervisor and student dashboards. 404 for another centre's request (ids aren't
 * confirmable); a student opening someone else's request goes back to their own list.
 */
export default async function HelpRequestDetailPage({ id, allowedRoles }: { id: string; allowedRoles: Role[] }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!allowedRoles.includes(user.role as Role)) redirect("/dashboard");

  const loaded = await loadHelpRequest(id);
  const req = loaded?.req;
  if (!loaded || !req || (user.role !== "SUPER_ADMIN" && req.centreId !== user.centerId)) notFound();
  if (user.role === "STUDENT" && req.studentId !== user.id) redirect("/dashboard/student/help");
  const { events } = loaded;
  // The request's own centre (a super admin sees every centre).
  const timeZone = await centreTimezone(req.centreId);
  const when = (d: Date) => formatInZone(d, timeZone, "dateTime");
  const steps = helpTimeline(req, events);
  const dealtWith = helpDealtWith(req.status, steps, timeZone);
  const staff = HELP_STAFF_ROLES.includes(user.role);
  const consoleHref =
    staff && req.enrollmentId && canRunConsole(user, req.session)
      ? `/dashboard/tutor/sessions/${req.session.id}/live?focus=${req.enrollmentId}`
      : null;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <PageCrumb label={staff ? `Help: ${req.student.name}` : "Help request"} />
      <main className="container mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-3">
        <section className="space-y-6 lg:col-span-2">
          {dealtWith && <Banner tone="success" testId="help-dealt-with">{dealtWith}</Banner>}
          <div className={`${card} space-y-3`}>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {staff ? `${req.student.name} asked for help` : "Your help request"}
            </h1>
            <p className="inline-block rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-900 dark:bg-blue-900/40 dark:text-blue-100">
              {HELP_STATUS_LABEL[req.status]}
            </p>
            <p className="whitespace-pre-wrap text-lg text-gray-900 dark:text-gray-100">
              {req.message || <span className="text-gray-600 dark:text-gray-300">No message — just asked for help.</span>}
            </p>
            {req.responseText && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-900/20">
                <p className="text-sm font-semibold text-blue-900 dark:text-blue-200">{staff ? "Reply" : "Your tutor replied"}</p>
                <p className="whitespace-pre-wrap text-gray-900 dark:text-gray-100">{req.responseText}</p>
              </div>
            )}
          </div>

          <div className={card}>
            <h2 className="mb-3 text-lg font-bold text-gray-900 dark:text-white">What you can do</h2>
            {consoleHref && (
              <Link
                href={consoleHref}
                className="mb-4 inline-flex min-h-12 items-center rounded-lg border-2 border-blue-700 px-4 py-2 font-semibold text-blue-800 hover:bg-blue-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-400 dark:border-blue-300 dark:text-blue-200 dark:hover:bg-blue-950"
              >
                Open in console
              </Link>
            )}
            <HelpRequestActions id={req.id} actions={helpActions(req.status, user.role)} canReply={staff} />
          </div>
        </section>

        <aside className="space-y-6">
          <dl className={`${card} grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm`}>
            <dt className="text-gray-600 dark:text-gray-300">Session</dt>
            <dd className="text-gray-900 dark:text-white">{req.session.title}</dd>
            <dt className="text-gray-600 dark:text-gray-300">Started</dt>
            <dd className="text-gray-900 dark:text-white">{when(req.session.startTime)}</dd>
            {req.exercise && (
              <>
                <dt className="text-gray-600 dark:text-gray-300">Exercise</dt>
                <dd className="text-gray-900 dark:text-white">{req.exercise.title}</dd>
              </>
            )}
            {staff && (
              <>
                <dt className="text-gray-600 dark:text-gray-300">Priority</dt>
                <dd className="text-gray-900 dark:text-white">{req.priority.toLowerCase()}</dd>
              </>
            )}
          </dl>

          <div className={card}>
            <h2 id="timeline" className="mb-3 text-lg font-bold text-gray-900 dark:text-white">Timeline</h2>
            <ol aria-labelledby="timeline" className="space-y-3">
              {steps.map((s) => (
                <li key={s.status} className={s.at ? "text-gray-900 dark:text-white" : "text-gray-600 dark:text-gray-300"}>
                  <span className="font-semibold">{s.status === "PENDING" ? "Asked for help" : HELP_STATUS_LABEL[s.status]}</span>
                  <span className="block text-sm">
                    {s.at ? (
                      <>
                        <time dateTime={s.at.toISOString()}>{when(s.at)}</time>
                        {s.by && ` · ${s.by}`}
                      </>
                    ) : (
                      "Not yet"
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </main>
    </div>
  );
}
