// @featuretrace:list-toolkit — Approvals (template D queue): status tabs, type filter, search and pages in the URL (UX-7b), the
// selected request (?id=) in the middle and approve / decline on the right. OPS-17: a request the viewer can't decide is
// read-only, marked "Waiting for <role>" (lib/approvals.ts); the routes refuse it anyway. AUD-security-3: a type nothing in the
// app applies (approvalHasEffect false) can only be declined.
// Layer: frontend
// Data flow: searchParams → parseListParams(APPROVALS_SPEC) → approvalsWhere (centre) → queue rows → selected request → ApprovalActions
// Related: lib/approvals.ts, lib/list-specs.ts, components/list/*, components/templates/QueueLayout.tsx, components/governance/ApprovalActions.tsx
import { APPROVAL_GONE, approvalDealtWith, approvalHasEffect, approvalWaitingFor } from "@/lib/approvals";
import { Banner } from "@/components/ui/Banner";
import { canViewCentreMoney } from "@/lib/supervisor-money";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ApprovalType, type ApprovalStatus } from "@prisma/client";
import { listHref, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { APPROVALS_SPEC, approvalsWhere } from "@/lib/list-specs";
import ListToolbar, { textLink } from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import ApprovalActions from "@/components/governance/ApprovalActions";
import { badge, label } from "@/components/tickets/ticketUi";
import { QueueLayout, queueRowClass } from "@/components/templates";
import { Segmented } from "@/components/ui/Segmented";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { parseLessonPlan, passageOf } from "@/lib/curriculum/lesson-plan";
import LessonPlanView from "@/components/curriculum/LessonPlanView";
import { canDecideSuggestion } from "@/lib/curriculum/lesson-suggestions";

const TABS = ["PENDING", "APPROVED", "REJECTED", "EXPIRED"] as const satisfies readonly ApprovalStatus[];
const STATUS_BADGE: Record<ApprovalStatus, string> = {
  PENDING: "bg-[#FCF5DD] text-[#6B4E05] dark:bg-amber-950/60 dark:text-amber-200",
  APPROVED: "bg-[#E9F5EE] text-[#1F5C39] dark:bg-green-950/60 dark:text-green-200",
  REJECTED: "bg-[#FDECEA] text-[#9B2A20] dark:bg-red-950/60 dark:text-red-200",
  EXPIRED: "bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200",
};

const BASE = "/dashboard/supervisor/governance/approvals";
const DAY = 86_400_000;
const ago = (d: Date, now: Date) => {
  const h = Math.max(0, Math.round((now.getTime() - d.getTime()) / 3_600_000));
  return h < 48 ? `${h} h` : `${Math.round(h / 24)} d`;
};

export default async function ApprovalsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!hasPermission(session, Permissions.APPROVAL_VIEW)) redirect("/dashboard");

  const sp = await searchParams;
  const timeZone = await centreTimezone(user.centerId);
  const p = parseListParams(sp, APPROVALS_SPEC);
  const { current, stateKey } = listState(p, APPROVALS_SPEC);
  // R2-12: a super admin decides for every centre (the Home lists them); everyone else for their own.
  const scope = user.role === "SUPER_ADMIN" ? undefined : user.centerId;
  const where = approvalsWhere(scope, p);
  const status = where.status as ApprovalStatus;
  // Switching tabs isn't narrowing; a type or search is.
  const narrowed = p.q !== "" || Boolean(p.filters.type);
  const [total, approvals, pendingCount] = await Promise.all([
    prisma.approvalRequest.count({ where }),
    prisma.approvalRequest.findMany({ where, orderBy: { createdAt: p.dir }, skip: p.skip, take: p.take }),
    prisma.approvalRequest.count({ where: { centreId: scope, status: "PENDING" } }),
  ]);
  const wanted = typeof sp.id === "string" ? sp.id : undefined;
  // NOT-10: a notification's link names one request. Outside this tab (already decided) it is still shown, with a banner;
  // gone (or another centre's) → a banner over the list.
  const linked = wanted && !approvals.some((x) => x.id === wanted)
    ? await prisma.approvalRequest.findFirst({ where: { id: wanted, ...(scope && { centreId: scope }) } })
    : null;
  const a = linked ?? approvals.find((x) => x.id === wanted) ?? approvals[0] ?? null;
  const gone = Boolean(wanted) && a?.id !== wanted;

  // Link the selected approval to its invoice (refunds via their payment) — only for viewers who can open invoices.
  const canViewInvoices = await canViewCentreMoney(session);
  let invoiceId: string | null = null;
  if (a && canViewInvoices) {
    if (a.resourceType === "Invoice") invoiceId = a.resourceId;
    else if (a.resourceType === "Refund") {
      const refund = await prisma.refund.findUnique({ where: { id: a.resourceId }, select: { payment: { select: { invoiceId: true } } } });
      invoiceId = refund?.payment.invoiceId ?? null;
    }
  }

  const now = new Date();
  const canApprove = hasPermission(session, Permissions.APPROVAL_APPROVE);
  // LP-5c: whoever may accept a lesson suggestion may also decline it (the reject route asks for APPROVAL_APPROVE).
  const canReject = hasPermission(session, Permissions.APPROVAL_REJECT) || (a?.type === "LESSON_SUGGESTION" && canApprove);
  const canApproveRefunds = hasPermission(session, Permissions.FINANCE_REFUND_APPROVE);
  const clearHref = listHref(BASE, {}, status === "PENDING" ? {} : { status });
  const expiringSoon = approvals.filter((x) => x.status === "PENDING" && x.expiresAt >= now && x.expiresAt.getTime() - now.getTime() < DAY).length;

  const expired = a ? a.status === "PENDING" && a.expiresAt < now : false;
  const own = a ? a.requestedById === user.id : false;
  // LP-15: a lesson suggestion waits for a supervisor or centre admin (the routes ask the same rule).
  const viewer = { id: user.id, role: user.role, canApproveRefunds, canDecideSuggestions: canDecideSuggestion(session, user.centerId ?? "") };
  const waitingFor = a ? approvalWaitingFor(viewer, a) : null;
  const canDecide = Boolean(a && a.status === "PENDING" && !expired && !own && waitingFor === null && ((canApprove && approvalHasEffect(a.type)) || canReject));
  const metadata = a?.metadata && typeof a.metadata === "object" && !Array.isArray(a.metadata) ? a.metadata : {};
  // LP-5c: a lesson suggestion shows its lesson, the tutor's note and the suggested plan instead of raw metadata.
  const suggestedPlan = a?.type === "LESSON_SUGGESTION" ? parseLessonPlan((metadata as Record<string, unknown>).plan) : null;
  const suggestedLesson = suggestedPlan && a
    ? await prisma.ageAssessmentLesson.findFirst({ where: { id: a.resourceId, isActive: true, OR: [{ centreId: null }, { centreId: a.centreId }] }, select: { id: true, assessmentAgeId: true } })
    : null;
  const shownMetadata = suggestedPlan
    ? Object.entries(metadata).filter(([k]) => ["lessonTitle", "title", "note", "quickCheck"].includes(k))
    : Object.entries(metadata);

  return (
    <QueueLayout
      listLabel="Approval requests"
      header={
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-5">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-xs uppercase tracking-[0.04em] text-ink-3 dark:text-gray-400">Governance</p>
              <h1 className="text-[22px] font-semibold text-ink dark:text-white">Approval Requests</h1>
            </div>
            <dl className="flex flex-wrap gap-7 text-[13px] text-ink-2 dark:text-gray-300">
              <div className="flex flex-col-reverse">
                <dt>pending</dt>
                <dd className="text-xl font-semibold text-ink dark:text-white">{pendingCount}</dd>
              </div>
              {status === "PENDING" && (
                <div className="flex flex-col-reverse">
                  <dt>expire within a day</dt>
                  <dd className={`text-xl font-semibold ${expiringSoon ? "text-amber-700 dark:text-amber-300" : "text-ink dark:text-white"}`}>{expiringSoon}</dd>
                </div>
              )}
            </dl>
            <Link href="/dashboard/supervisor/governance/audit" className={textLink}>Audit log</Link>
          </div>
          {gone && <Banner tone="info" testId="approval-gone">{APPROVAL_GONE}</Banner>}
          {a && a.id === wanted && approvalDealtWith(a, timeZone) && <Banner tone="success" testId="approval-dealt-with">{approvalDealtWith(a, timeZone)}</Banner>}
          <nav aria-label="Approval status">
            <Segmented
              label="Approval status"
              value={status}
              options={TABS.map((t) => ({ value: t, label: label(t), href: listHref(BASE, { ...current, status: undefined }, t === "PENDING" ? {} : { status: t }) }))}
            />
          </nav>
          <ListToolbar
            id="approvals"
            label="Approval requests"
            searchLabel="Search requester, approver or resource"
            stateKey={stateKey}
            clearHref={clearHref}
            filtered={narrowed}
            total={total}
            noun={["request", "requests"]}
            selects={[{ name: "type", label: "Type", value: p.filters.type, any: "All types", options: Object.values(ApprovalType).map((t) => [t, label(t)] as const) }]}
          >
            {status !== "PENDING" && <input type="hidden" name="status" value={status} />}
          </ListToolbar>
        </div>
      }
      list={
        approvals.length === 0 ? (
          <div className="p-4">
            <EmptyState filtered={narrowed} clearHref={clearHref} none={`No ${label(status).toLowerCase()} requests.`} />
          </div>
        ) : (
          <>
            <ul>
              {approvals.map((x) => {
                const past = x.status === "PENDING" && x.expiresAt < now;
                const waiting = x.status === "PENDING" && !past ? approvalWaitingFor(viewer, x) : null;
                return (
                  <li key={x.id}>
                    <Link href={listHref(BASE, current, { id: x.id, page: current.page })} scroll={false} aria-current={x.id === a?.id ? "true" : undefined} className={queueRowClass(x.id === a?.id)}>
                      <span className="flex items-baseline gap-2">
                        <span className="flex-1 text-sm font-semibold text-ink dark:text-white">{label(x.type)}</span>
                        <span className="font-mono text-xs text-ink-3 dark:text-gray-400">{ago(x.createdAt, now)}</span>
                      </span>
                      <span className="text-[13px] text-ink-2 dark:text-gray-300">{x.requestedByName}</span>
                      <span className="flex flex-wrap gap-1.5">
                        <span className={`${badge} ${STATUS_BADGE[x.status]}`}>{label(x.status)}</span>
                        {past && <span className={`${badge} bg-[#4A5260] text-white`}>Past expiry</span>}
                        {waiting && <span className={`${badge} bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200`}>Waiting for {waiting}</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="px-4 py-2">
              <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
            </div>
          </>
        )
      }
      preview={
        a ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold text-ink dark:text-white">{label(a.type)}</h2>
              <span className={`${badge} ${STATUS_BADGE[a.status]}`}>{label(a.status)}</span>
              {expired && <span className={`${badge} bg-[#4A5260] text-white`}>Past expiry</span>}
              {a.status === "PENDING" && !expired && waitingFor && (
                <span className={`${badge} bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200`}>Waiting for {waitingFor}</span>
              )}
            </div>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 [overflow-wrap:anywhere] gap-y-2 rounded-card border border-line bg-white p-5 text-[13px] dark:border-gray-700 dark:bg-gray-800">
              <dt className="text-ink-2 dark:text-gray-300">Requested by</dt>
              <dd className="font-medium text-ink dark:text-white">{a.requestedByName}</dd>
              <dt className="text-ink-2 dark:text-gray-300">Requested</dt>
              <dd className="font-mono text-xs text-ink dark:text-gray-100">{formatInZone(a.createdAt, timeZone, "stamp")}</dd>
              <dt className="text-ink-2 dark:text-gray-300">Expires</dt>
              <dd className="font-mono text-xs text-ink dark:text-gray-100">{formatInZone(a.expiresAt, timeZone, "stamp")}</dd>
              <dt className="text-ink-2 dark:text-gray-300">Resource</dt>
              <dd className="text-ink dark:text-gray-100">
                {invoiceId ? (
                  <Link href={`/dashboard/supervisor/fees/invoices/${invoiceId}`} className="font-semibold text-[var(--role-ink,#0E6E78)] underline underline-offset-4 dark:text-blue-300">
                    View invoice{a.resourceType === "Refund" ? " for this refund" : ""}
                  </Link>
                ) : (
                  <>
                    {a.resourceType} <span className="font-mono text-xs">{a.resourceId}</span>
                  </>
                )}
              </dd>
              {suggestedLesson && (
                <>
                  <dt className="text-ink-2 dark:text-gray-300">Lesson</dt>
                  <dd>
                    <Link href={`/admin/assessments/${suggestedLesson.assessmentAgeId}/lessons/${suggestedLesson.id}`} className="font-semibold text-[var(--role-ink,#0E6E78)] underline underline-offset-4 dark:text-blue-300">
                      Open the lesson as your centre uses it
                    </Link>
                  </dd>
                </>
              )}
              {shownMetadata.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-ink-2 dark:text-gray-300">{k}</dt>
                  <dd className="break-all text-ink dark:text-gray-100">{typeof v === "object" ? JSON.stringify(v) : String(v)}</dd>
                </div>
              ))}
            </dl>
            {suggestedPlan?.ok && (
              <section className="rounded-card border border-line bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
                <h3 className="mb-2 text-sm font-semibold text-ink dark:text-white">Suggested lesson plan</h3>
                <LessonPlanView plan={suggestedPlan.plan} passage={passageOf(suggestedPlan.plan)} />
              </section>
            )}
            {a.status !== "PENDING" && (
              <p className="text-sm text-ink-2 dark:text-gray-300">
                {label(a.status)} by {a.approvedByName ?? "—"}
                {a.approvedAt && ` on ${formatInZone(a.approvedAt, timeZone, "stamp")}`}
                {a.comment && <>: <q>{a.comment}</q></>}
              </p>
            )}
          </>
        ) : (
          <p className="text-sm text-ink-2 dark:text-gray-300">Nothing selected.</p>
        )
      }
      panel={
        <>
          <h2 className="text-base font-semibold text-ink dark:text-white">Decision</h2>
          {canDecide && a ? (
            <>
              {!approvalHasEffect(a.type) && (
                <p className="mb-3 text-sm text-ink-2 dark:text-gray-300">Nothing in the app applies this kind of request, so it can only be declined.</p>
              )}
              <ApprovalActions key={a.id} id={a.id} canApprove={canApprove && approvalHasEffect(a.type)} canReject={canReject} />
            </>
          ) : (
            <p className="text-sm text-ink-2 dark:text-gray-300">
              {!a
                ? "Select a request to decide it."
                : a.status !== "PENDING"
                  ? "This request has been decided."
                  : expired
                    ? "This request is past its expiry and can no longer be decided."
                    : own
                      ? "You raised this request, so another approver must decide it."
                      : waitingFor
                        ? `Waiting for ${waitingFor}. You can read this request, but only ${waitingFor} can decide it.`
                        : "You can't decide this kind of request."}
            </p>
          )}
        </>
      }
    />
  );
}
