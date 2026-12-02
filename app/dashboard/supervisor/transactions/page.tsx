// @featuretrace:list-toolkit — Payments & refunds: Refunds / Payments views, each searchable, filterable, dated, sorted and paged (UX-7b).
// Layer: frontend
// Data flow: searchParams → parseListParams(TRANSACTIONS_SPEC) → paymentsWhere / refundsWhere (centre) → tables
// Related: lib/list-specs.ts, components/list/*
import Link from "next/link";
import { redirect } from "next/navigation";
import { PaymentMethod, RefundStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasAnyPermission, hasPermission, Permissions } from "@/lib/rbac";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { listHref, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { TRANSACTIONS_SPEC, paymentsWhere, refundsWhere } from "@/lib/list-specs";
import ListToolbar, { field, fieldLabel } from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import SortHeader from "@/components/list/SortHeader";
import { card, money, shortDate, statusClass, td, th } from "@/components/finance/format";
import { ActionButton } from "@/components/finance/FinanceForms";

const BASE = "/dashboard/supervisor/transactions";
const words = (v: string) => v.replace(/_/g, " ").toLowerCase();

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasAnyPermission(session, [Permissions.FINANCE_PAYMENT_VIEW, Permissions.FINANCE_REFUND_VIEW])) {
    redirect("/dashboard");
  }

  const { user } = session;
  const centreId = user.centerId;
  const canViewPayments = hasPermission(session, Permissions.FINANCE_PAYMENT_VIEW);
  const canViewRefunds = hasPermission(session, Permissions.FINANCE_REFUND_VIEW);
  const canApprove = hasPermission(session, Permissions.FINANCE_REFUND_APPROVE);

  const p = parseListParams(await searchParams, TRANSACTIONS_SPEC);
  // A view the viewer can't see falls back to the one they can.
  const view = (p.filters.view === "payments" && canViewPayments) || !canViewRefunds ? "payments" : "refunds";
  const { current, filtered, stateKey } = listState(p, TRANSACTIONS_SPEC);
  // Choosing the Payments view isn't narrowing the list.
  const narrowed = filtered && (p.q !== "" || Object.entries(p.filters).some(([k, v]) => k !== "view" && v));
  const tz = await centreTimezone(centreId);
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
  const sortHead = (label: string, key: "date" | "amount") => (
    <SortHeader label={label} sortKey={key} sort={p.sort} dir={p.dir} base={BASE} current={current} defaultDir="desc" className={th} />
  );
  const views = [
    ...(canViewRefunds ? [["refunds", "Refunds"] as const] : []),
    ...(canViewPayments ? [["payments", "Payments"] as const] : []),
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">

      <main className="container mx-auto px-4 py-8 flex-1 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Payments &amp; Refunds</h1>
            <p className="text-gray-600 dark:text-gray-400">
              {pendingCount > 0 ? `${pendingCount} refund request(s) awaiting approval` : "No refunds awaiting approval"}
            </p>
          </div>
          <Link href="/dashboard/supervisor/fees" className="inline-flex min-h-11 items-center text-blue-700 dark:text-blue-300 font-medium underline">
            Fees &amp; invoices →
          </Link>
        </div>

        {views.length > 1 && (
          <nav aria-label="Show" className="flex gap-2">
            {views.map(([v, label]) => (
              <Link
                key={v}
                href={listHref(BASE, {}, v === "refunds" ? {} : { view: v })}
                aria-current={view === v ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-lg px-4 font-medium ${
                  view === v ? "bg-blue-600 text-white" : "bg-white text-gray-800 ring-1 ring-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-200 dark:ring-gray-600"
                }`}
              >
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
          selects={
            view === "payments"
              ? [{ name: "method", label: "Method", value: p.filters.method, any: "Any", options: Object.values(PaymentMethod).map((m) => [m, words(m)] as const) }]
              : [{ name: "status", label: "Status", value: p.filters.status, any: "Any", options: Object.values(RefundStatus).map((m) => [m, words(m)] as const) }]
          }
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

        {view === "refunds" && (
          <section className={card} aria-labelledby="refunds-heading">
            <h2 id="refunds-heading" className="p-6 pb-3 text-xl font-bold text-gray-900 dark:text-white">Refunds</h2>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
              <table className="w-full text-left">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className={th}>Refund</th><th className={th}>Invoice</th><th className={th}>Student</th>
                    {sortHead("Amount", "amount")}<th className={th}>Reason</th>{sortHead("Requested", "date")}
                    <th className={th}>Status</th><th className={th}><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {refunds.length === 0 && <tr><td className={td} colSpan={8}><EmptyState filtered={narrowed} clearHref={BASE} none="No refunds." /></td></tr>}
                  {refunds.map((r) => {
                    const ownRequest = r.requestedBy.id === user.id;
                    return (
                      <tr key={r.id}>
                        <td className={td}>{r.refundNumber}</td>
                        <td className={td}>
                          <Link href={`/dashboard/supervisor/fees/invoices/${r.payment.invoice.id}`} className="text-blue-600 dark:text-blue-400 hover:underline">
                            {r.payment.invoice.invoiceNumber}
                          </Link>
                        </td>
                        <td className={td}>{r.payment.invoice.studentAccount.student.name}</td>
                        <td className={td}>{money(r.amount.toNumber())}</td>
                        <td className={td}>{r.reason}</td>
                        <td className={td}>{r.requestedBy.name} · {shortDate(r.createdAt)}</td>
                        <td className={td}>
                          <span className={statusClass(r.status)}>{r.status}</span>
                          {r.approvedBy && <div className="text-xs text-gray-500 mt-1">by {r.approvedBy.name}</div>}
                        </td>
                        <td className={td}>
                          {canApprove && r.status === "PENDING" && (
                            <ActionButton
                              url={`/api/finance/refunds/${r.id}/approve`}
                              disabled={ownRequest}
                              title={ownRequest ? "You can't approve your own refund request" : undefined}
                              confirmText={`Approve refund ${r.refundNumber} for ${money(r.amount.toNumber())}?`}
                            >
                              Approve
                            </ActionButton>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {view === "payments" && (
          <section className={card} aria-labelledby="payments-heading">
            <h2 id="payments-heading" className="p-6 pb-3 text-xl font-bold text-gray-900 dark:text-white">Payments</h2>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
              <table className="w-full text-left">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    {sortHead("Date", "date")}<th className={th}>Invoice</th><th className={th}>Student</th>
                    {sortHead("Amount", "amount")}<th className={th}>Method</th><th className={th}>Reference</th><th className={th}>Recorded by</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {payments.length === 0 && <tr><td className={td} colSpan={7}><EmptyState filtered={narrowed} clearHref={`${BASE}?view=payments`} none="No payments." /></td></tr>}
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className={td}>{shortDate(p.paymentDate)}</td>
                      <td className={td}>
                        <Link href={`/dashboard/supervisor/fees/invoices/${p.invoice.id}`} className="text-blue-600 dark:text-blue-400 hover:underline">
                          {p.invoice.invoiceNumber}
                        </Link>
                      </td>
                      <td className={td}>{p.invoice.studentAccount.student.name}</td>
                      <td className={td}>{money(p.amount.toNumber())}</td>
                      <td className={td}>{p.method.replace("_", " ")}</td>
                      <td className={td}>{p.reference ?? "—"}</td>
                      <td className={td}>{p.recordedBy.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
      </main>
    </div>
  );
}
