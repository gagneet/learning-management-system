// @featuretrace:refund-reject — Pending refunds get Approve and Reject; a rejected row shows its reason.
// Layer: frontend
// Data flow: refundsWhere (centre) → rows → ActionButton / RejectRefundButton (centre-scoped)
// @featuretrace:list-toolkit — Payments & refunds (template B ledger): Refunds / Payments views, each searchable, filterable, dated,
// sorted and paged (UX-7b), with a Decimal sum of every matching row in the footer.
// Layer: frontend
// Data flow: searchParams → parseListParams(TRANSACTIONS_SPEC) → paymentsWhere / refundsWhere (centre) → tables
// @featuretrace:super-admin-scope — OPS-12: a super admin sees every centre's payments and refunds (Centre column, Centre filter
// ?centreId=) and may still decide refunds in any centre.
// Related: lib/list-specs.ts, components/list/*
import { canViewCentreMoney } from "@/lib/supervisor-money";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PaymentMethod, RefundStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasAnyPermission, hasPermission, Permissions } from "@/lib/rbac";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { centreOptions, centreScope } from "@/lib/centre-scope";
import { listHref, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { TRANSACTIONS_SPEC, paymentsWhere, refundsWhere } from "@/lib/list-specs";
import ListToolbar, { field, fieldLabel, textLink } from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import SortHeader from "@/components/list/SortHeader";
import { money, num, shortDate, statusClass, statusLabel } from "@/components/finance/format";
import { DataTable, ListPage, TD, TH } from "@/components/templates";
import { ActionButton, RejectRefundButton } from "@/components/finance/FinanceForms";

const BASE = "/dashboard/supervisor/transactions";
const words = (v: string) => v.replace(/_/g, " ").toLowerCase();

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  // A supervisor reads payments and refunds while their centre has supervisorCanSeeMoney on (D5); deciding refunds needs FINANCE_REFUND_APPROVE (finance admin, centre admin).
  const supervisorReads = session.user.role === "CENTER_SUPERVISOR" && (await canViewCentreMoney(session));
  if (!supervisorReads && !hasAnyPermission(session, [Permissions.FINANCE_PAYMENT_VIEW, Permissions.FINANCE_REFUND_VIEW])) {
    redirect("/dashboard");
  }

  const { user } = session;
  const canViewPayments = supervisorReads || hasPermission(session, Permissions.FINANCE_PAYMENT_VIEW);
  const canViewRefunds = supervisorReads || hasPermission(session, Permissions.FINANCE_REFUND_VIEW);
  const canApprove = hasPermission(session, Permissions.FINANCE_REFUND_APPROVE);

  const p = parseListParams(await searchParams, TRANSACTIONS_SPEC);
  // OPS-12: undefined = every centre (a super admin with no centre filter); everyone else is held to their own centre.
  const centres = await centreOptions(session);
  const centreId = centreScope(session, p.filters.centreId, centres);
  const centreName = new Map(centres.map((c) => [c.id, c.name]));
  const showCentre = centres.length > 0 && !centreId;
  const extra = showCentre ? 1 : 0;
  // A view the viewer can't see falls back to the one they can.
  const view = (p.filters.view === "payments" && canViewPayments) || !canViewRefunds ? "payments" : "refunds";
  const { current, filtered, stateKey } = listState(p, TRANSACTIONS_SPEC);
  // Choosing the Payments view isn't narrowing the list.
  const narrowed = filtered && (p.q !== "" || Object.entries(p.filters).some(([k, v]) => k !== "view" && v));
  const tz = await centreTimezone(centreId ?? user.centerId);
  const tzOf = (id: string) => centres.find((c) => c.id === id)?.timezone ?? tz;
  const pw = paymentsWhere(centreId, p, tz);
  const rw = refundsWhere(centreId, p, tz);

  const [total, payments, refunds, pendingCount] = await Promise.all([
    view === "payments" ? prisma.payment.count({ where: pw }) : prisma.refund.count({ where: rw }),
    view === "payments"
      ? prisma.payment.findMany({
          where: pw,
          include: {
            invoice: { select: { id: true, invoiceNumber: true, studentAccount: { select: { student: { select: { name: true } } } } } },
            recordedBy: { select: { name: true } },
          },
          orderBy: p.sort === "amount" ? [{ amount: p.dir }] : [{ paymentDate: p.dir }],
          skip: p.skip,
          take: p.take,
        })
      : Promise.resolve([]),
    view === "refunds"
      ? prisma.refund.findMany({
          where: rw,
          include: {
            payment: { select: { invoice: { select: { id: true, invoiceNumber: true, studentAccount: { select: { student: { select: { name: true } } } } } } } },
            requestedBy: { select: { id: true, name: true } },
            approvedBy: { select: { name: true } },
          },
          orderBy: p.sort === "amount" ? [{ amount: p.dir }] : [{ createdAt: p.dir }],
          skip: p.skip,
          take: p.take,
        })
      : Promise.resolve([]),
    canViewRefunds ? prisma.refund.count({ where: { centreId, status: "PENDING" } }) : 0,
  ]);
  // The ledger's sum over every row matching the filters (not just this page), summed as Decimal in the database.
  const sum = view === "payments"
    ? (await prisma.payment.aggregate({ where: pw, _sum: { amount: true } }))._sum.amount
    : (await prisma.refund.aggregate({ where: rw, _sum: { amount: true } }))._sum.amount;
  const sumTotal = sum ? sum.toNumber() : 0;
  const sortHead = (label: string, key: "date" | "amount") => (
    <SortHeader label={label} sortKey={key} sort={p.sort} dir={p.dir} base={BASE} current={current} defaultDir="desc" className={TH} />
  );
  const views = [
    ...(canViewRefunds ? [["refunds", "Refunds"] as const] : []),
    ...(canViewPayments ? [["payments", "Payments"] as const] : []),
  ];

  const tab = (on: boolean) =>
    `inline-flex h-9 items-center rounded-lg px-3.5 text-[13px] font-medium [@media(pointer:coarse)]:h-11 ${
      on ? "bg-white text-ink shadow-sm dark:bg-gray-900 dark:text-white" : "text-ink-2 hover:text-ink dark:text-gray-300 dark:hover:text-white"
    }`;
  const invoiceLink = (id: string, n: string) => (
    <Link href={`/dashboard/supervisor/fees/invoices/${id}`} className="inline-flex min-h-11 items-center font-mono font-semibold text-[var(--role-ink,#0E6E78)] underline-offset-4 hover:underline dark:text-blue-300">
      {n}
    </Link>
  );
  const foot = (cols: number, amountCol: number) => (
    <tfoot className="border-t-2 border-line bg-paper dark:border-gray-600 dark:bg-gray-900">
      <tr>
        <th scope="row" colSpan={amountCol - 1} className={`${TD} text-left font-semibold`}>
          Total, {total} {view === "payments" ? (total === 1 ? "payment" : "payments") : total === 1 ? "refund" : "refunds"}{narrowed ? " matching the filters" : ""}
        </th>
        <td className={`${TD} ${num} font-semibold`}>{money(sumTotal)}</td>
        <td className={TD} colSpan={cols - amountCol} />
      </tr>
    </tfoot>
  );

  return (
    <ListPage
      eyebrow="Finance"
      title="Payments & Refunds"
      description={pendingCount > 0 ? `${pendingCount} refund request${pendingCount === 1 ? "" : "s"} awaiting approval.` : "No refunds awaiting approval."}
      actions={<Link href="/dashboard/supervisor/fees" className={textLink}>Fees &amp; invoices</Link>}
      toolbar={
        <>
          {views.length > 1 && (
            <nav aria-label="Show" className="inline-flex w-fit gap-0.5 rounded-[10px] bg-subtle p-[3px] dark:bg-gray-700">
              {views.map(([v, label]) => (
                <Link key={v} href={listHref(BASE, { centreId: current.centreId }, v === "refunds" ? {} : { view: v })} aria-current={view === v ? "page" : undefined} className={tab(view === v)}>
                  {label}
                </Link>
              ))}
            </nav>
          )}
          <ListToolbar
            id="tx"
            label={view === "payments" ? "Payments" : "Refunds"}
            searchLabel={view === "payments" ? "Search invoice, student or reference" : "Search refund, invoice, student or reason"}
            stateKey={stateKey}
            clearHref={view === "payments" ? `${BASE}?view=payments` : BASE}
            filtered={narrowed}
            total={total}
            noun={view === "payments" ? ["payment", "payments"] : ["refund", "refunds"]}
            selects={[
              ...(view === "payments"
                ? [{ name: "method", label: "Method", value: p.filters.method, any: "Any", options: Object.values(PaymentMethod).map((m) => [m, words(m)] as const) }]
                : [{ name: "status", label: "Status", value: p.filters.status, any: "Any", options: Object.values(RefundStatus).map((m) => [m, words(m)] as const) }]),
              ...(centres.length > 0
                ? [{ name: "centreId", label: "Centre", value: centreId, any: "All centres", options: centres.map((c) => [c.id, c.name] as const) }]
                : []),
            ]}
          >
            {view === "payments" && <input type="hidden" name="view" value="payments" />}
            <div>
              <label htmlFor="tx-from" className={fieldLabel}>From</label>
              <input id="tx-from" type="date" name="from" defaultValue={p.filters.from} className={field} />
            </div>
            <div>
              <label htmlFor="tx-to" className={fieldLabel}>To</label>
              <input id="tx-to" type="date" name="to" defaultValue={p.filters.to} className={field} />
            </div>
            {current.sort && <input type="hidden" name="sort" value={current.sort} />}
            {current.dir && <input type="hidden" name="dir" value={current.dir} />}
          </ListToolbar>
        </>
      }
      pager={<Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />}
    >
      {view === "refunds" && (
        <section aria-labelledby="refunds-heading" className="flex flex-col gap-3">
          <h2 id="refunds-heading" className="text-base font-semibold text-ink dark:text-white">Refunds</h2>
          {refunds.length === 0 ? (
            <EmptyState filtered={narrowed} clearHref={BASE} none="No refunds." />
          ) : (
            <DataTable caption="Refunds. Column headers with links sort the table." minWidth={960}>
              <thead>
                <tr>
                  <th scope="col" className={TH}>Refund</th><th scope="col" className={TH}>Invoice</th><th scope="col" className={TH}>Student</th>
                  {showCentre && <th scope="col" className={TH}>Centre</th>}
                  {sortHead("Amount", "amount")}<th scope="col" className={TH}>Reason</th>{sortHead("Requested", "date")}
                  <th scope="col" className={TH}>Status</th><th scope="col" className={TH}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {refunds.map((r) => {
                  const ownRequest = r.requestedBy.id === user.id;
                  return (
                    <tr key={r.id}>
                      <td className={`${TD} font-mono text-xs`}>{r.refundNumber}</td>
                      <td className={TD}>{invoiceLink(r.payment.invoice.id, r.payment.invoice.invoiceNumber)}</td>
                      <td className={TD}>{r.payment.invoice.studentAccount.student.name}</td>
                      {showCentre && <td className={TD}>{centreName.get(r.centreId) ?? "—"}</td>}
                      <td className={`${TD} ${num}`}>{money(r.amount.toNumber())}</td>
                      <td className={TD}>{r.reason}</td>
                      <td className={TD}>
                        {r.requestedBy.name}
                        <span className="block font-mono text-xs text-ink-2 dark:text-gray-300">{shortDate(r.createdAt, tzOf(r.centreId))}</span>
                      </td>
                      <td className={TD}>
                        <span className={statusClass(r.status)}>{statusLabel(r.status)}</span>
                        {r.approvedBy && <span className="mt-1 block text-xs text-ink-2 dark:text-gray-300">by {r.approvedBy.name}</span>}
                        {r.rejectionReason && <span className="mt-1 block text-xs text-ink-2 dark:text-gray-300">Reason: {r.rejectionReason}</span>}
                      </td>
                      <td className={TD}>
                        {canApprove && r.status === "PENDING" && (
                          <div className="flex flex-wrap items-start gap-2">
                          <ActionButton
                            url={`/api/finance/refunds/${r.id}/approve`}
                            disabled={ownRequest}
                            title={ownRequest ? "You can't approve your own refund request" : undefined}
                            confirmText={`Approve refund ${r.refundNumber} for ${money(r.amount.toNumber())}?`}
                            confirmLabel="Yes, approve"
                          >
                            Approve
                          </ActionButton>
                          <RejectRefundButton
                            refundId={r.id}
                            refundNumber={r.refundNumber}
                            disabled={ownRequest}
                            title={ownRequest ? "You can't reject your own refund request" : undefined}
                          />
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              {foot(8 + extra, 4 + extra)}
            </DataTable>
          )}
        </section>
      )}

      {view === "payments" && (
        <section aria-labelledby="payments-heading" className="flex flex-col gap-3">
          <h2 id="payments-heading" className="text-base font-semibold text-ink dark:text-white">Payments</h2>
          {payments.length === 0 ? (
            <EmptyState filtered={narrowed} clearHref={`${BASE}?view=payments`} none="No payments." />
          ) : (
            <DataTable caption="Payments ledger. Column headers with links sort the table." minWidth={860}>
              <thead>
                <tr>
                  {sortHead("Date", "date")}<th scope="col" className={TH}>Invoice</th><th scope="col" className={TH}>Student</th>
                  {showCentre && <th scope="col" className={TH}>Centre</th>}
                  {sortHead("Amount", "amount")}<th scope="col" className={TH}>Method</th><th scope="col" className={TH}>Reference</th><th scope="col" className={TH}>Recorded by</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((pay) => (
                  <tr key={pay.id}>
                    <td className={`${TD} font-mono text-xs`}>{shortDate(pay.paymentDate, tzOf(pay.centreId))}</td>
                    <td className={TD}>{invoiceLink(pay.invoice.id, pay.invoice.invoiceNumber)}</td>
                    <td className={TD}>{pay.invoice.studentAccount.student.name}</td>
                    {showCentre && <td className={TD}>{centreName.get(pay.centreId) ?? "—"}</td>}
                    <td className={`${TD} ${num}`}>{money(pay.amount.toNumber())}</td>
                    <td className={TD}>{statusLabel(pay.method)}</td>
                    <td className={`${TD} font-mono text-xs`}>{pay.reference ?? "—"}</td>
                    <td className={TD}>{pay.recordedBy.name}</td>
                  </tr>
                ))}
              </tbody>
              {foot(7 + extra, 4 + extra)}
            </DataTable>
          )}
        </section>
      )}
    </ListPage>
  );
}
