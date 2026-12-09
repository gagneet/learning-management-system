// @featuretrace:list-toolkit — Fees (template B): aging buckets of unpaid balances, then the invoice table with status chips,
// search, sortable Due/Balance and pages (UX-7b), then fee plans and the new-invoice form for those allowed.
// Layer: frontend
// Data flow: searchParams → parseListParams(INVOICES_SPEC) → invoicesWhere (centre) → table; unpaid invoices → agingBuckets → BarChart
// Related: lib/list-specs.ts, lib/finance/display.ts, components/list/*, components/charts/BarChart.tsx
import { canViewCentreMoney } from "@/lib/supervisor-money";
import Link from "next/link";
import { redirect } from "next/navigation";
import { InvoiceStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { listHref, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { INVOICES_SPEC, invoicesWhere } from "@/lib/list-specs";
import { agingBuckets, invoiceDisplay, UNPAID_STATUSES } from "@/lib/finance/display";
import { dayRangeInZone } from "@/lib/academic/timezone";
import ListToolbar, { textLink } from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import SortHeader from "@/components/list/SortHeader";
import { BarChart } from "@/components/charts/BarChart";
import { DataTable, ListPage, TD, TH } from "@/components/templates";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { card, money, num, shortDate, statusClass, statusLabel } from "@/components/finance/format";
import { ActionButton, EditFeePlan, FeePlanForm, InvoiceForm } from "@/components/finance/FinanceForms";

const STATUSES = Object.values(InvoiceStatus);
const BASE = "/dashboard/supervisor/fees";
const ORDER = {
  created: (d: "asc" | "desc") => [{ createdAt: d }],
  due: (d: "asc" | "desc") => [{ dueDate: d }],
  balance: (d: "asc" | "desc") => [{ balance: d }, { dueDate: "asc" as const }],
};
const H2 = "text-base font-semibold text-ink dark:text-white";
const chip = (on: boolean) =>
  `inline-flex min-h-9 items-center rounded-full border px-3 text-[13px] [@media(pointer:coarse)]:min-h-11 ${
    on ? "border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink" : "border-line bg-white text-ink-2 hover:border-line-hover dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
  }`;

export default async function FeesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  // Finance roles, or a supervisor whose centre turned on supervisorCanSeeMoney (D5).
  if (!(await canViewCentreMoney(session))) redirect("/dashboard");

  const { user } = session;
  const centreId = user.centerId;
  const tz = await centreTimezone(centreId);
  const canManagePlans = hasPermission(session, Permissions.FINANCE_FEE_PLAN_CREATE);
  const canInvoice = hasPermission(session, Permissions.FINANCE_INVOICE_CREATE);

  const p = parseListParams(await searchParams, INVOICES_SPEC);
  const { current, filtered, stateKey } = listState(p, INVOICES_SPEC);
  const statusFilter = p.filters.status as InvoiceStatus | undefined;
  // R2-3: one centre day for the filter, the chart and every chip
  const todayStart = dayRangeInZone(new Date(), tz).start;
  const where = invoicesWhere(centreId, p, todayStart);

  const [feePlans, invoices, students, total, unpaid] = await Promise.all([
    prisma.feePlan.findMany({
      where: { centreId },
      include: { _count: { select: { invoices: true } } },
      orderBy: [{ status: "asc" }, { name: "asc" }],
    }),
    prisma.invoice.findMany({
      where,
      include: { studentAccount: { include: { student: { select: { name: true } } } } },
      orderBy: ORDER[p.sort](p.dir),
      skip: p.skip,
      take: p.take,
    }),
    canInvoice
      ? prisma.user.findMany({
          where: { centerId: centreId, role: "STUDENT", deactivatedAt: null },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    prisma.invoice.count({ where }),
    prisma.invoice.findMany({
      where: { centreId, status: { in: [...UNPAID_STATUSES] } },
      select: { dueDate: true, balance: true, status: true },
    }),
  ]);

  const aging = agingBuckets(unpaid.map((i) => ({ dueDate: i.dueDate, balance: i.balance.toNumber(), status: i.status })), todayStart);
  const owed = aging.reduce((s, b) => s + b.amount, 0);
  const late = aging.slice(1).reduce((s, b) => s + b.amount, 0);

  const planRows = feePlans.map((fp) => ({
    id: fp.id,
    name: fp.name,
    description: fp.description,
    amount: fp.amount.toNumber(),
    currency: fp.currency,
    frequency: fp.frequency,
    status: fp.status,
    invoiceCount: fp._count.invoices,
  }));

  return (
    <ListPage
      eyebrow="Finance"
      title="Fees & Invoices"
      description="Fee plans, invoicing and balances for your centre."
      actions={<Link href="/dashboard/supervisor/transactions" className={textLink}>Payments &amp; refunds</Link>}
      toolbar={
        <BarChart
          title="How late are unpaid balances?"
          note={`${money(owed)} owed · ${money(late)} past due`}
          action={<Link href={listHref(BASE, {}, { status: "OVERDUE" })} className={textLink}>Overdue invoices</Link>}
          data={aging.map((b) => ({ label: `${b.label} (${b.count})`, value: b.amount, color: b.color }))}
          valueLabel="Unpaid balance"
          format={(v) => money(v)}
          height={180}
        />
      }
    >
      <section className="flex flex-col gap-4" aria-labelledby="invoices-heading">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="invoices-heading" className={`${H2} mr-auto`}>Invoices</h2>
          <nav aria-label="Filter invoices by status" className="flex flex-wrap gap-1.5">
            {[undefined, ...STATUSES].map((s) => (
              <Link
                key={s ?? "all"}
                href={listHref(BASE, { ...current, status: undefined }, s ? { status: s } : {})}
                aria-current={statusFilter === s ? "page" : undefined}
                className={chip(statusFilter === s)}
              >
                {s ? statusLabel(s) : "All"}
              </Link>
            ))}
          </nav>
        </div>
        <ListToolbar
          id="invoices"
          label="Invoices"
          searchLabel="Search invoice number or student"
          stateKey={stateKey}
          clearHref={BASE}
          filtered={filtered}
          total={total}
          noun={["invoice", "invoices"]}
          selects={[]}
        >
          {statusFilter && <input type="hidden" name="status" value={statusFilter} />}
          {current.sort && <input type="hidden" name="sort" value={current.sort} />}
          {current.dir && <input type="hidden" name="dir" value={current.dir} />}
        </ListToolbar>
        {invoices.length === 0 ? (
          <EmptyState filtered={filtered} clearHref={BASE} none="No invoices yet." />
        ) : (
          <DataTable caption="Invoices. Column headers with links sort the table." minWidth={760}>
            <thead>
              <tr>
                <th scope="col" className={TH}>Invoice</th>
                <th scope="col" className={TH}>Student</th>
                <SortHeader label="Due" sortKey="due" sort={p.sort} dir={p.dir} base={BASE} current={current} className={TH} />
                <th scope="col" className={`${TH} ${num}`}>Total</th>
                <SortHeader label="Balance" sortKey="balance" sort={p.sort} dir={p.dir} base={BASE} current={current} defaultDir="desc" className={`${TH} ${num}`} />
                <th scope="col" className={TH}>Status</th>
                <th scope="col" className={TH}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((i) => ({ ...i, display: invoiceDisplay({ status: i.status, balance: i.balance.toNumber(), dueDate: i.dueDate }, todayStart) })).map((inv) => (
                <tr key={inv.id}>
                  <td className={TD}>
                    <Link href={`${BASE}/invoices/${inv.id}`} className="inline-flex min-h-11 items-center font-mono font-semibold text-[var(--role-ink,#0E6E78)] underline-offset-4 hover:underline dark:text-blue-300">
                      {inv.invoiceNumber}
                    </Link>
                  </td>
                  <td className={TD}>{inv.studentAccount.student.name}</td>
                  <td className={`${TD} font-mono text-xs`}>{shortDate(inv.dueDate, tz)}</td>
                  <td className={`${TD} ${num}`}>{money(inv.total.toNumber())}</td>
                  <td className={`${TD} ${num} font-semibold`}>{money(inv.balance.toNumber())}</td>
                  <td className={TD}><span className={statusClass(inv.display.key)}>{inv.display.label}</span></td>
                  <td className={TD}>
                    {canInvoice && inv.status === "DRAFT" && (
                      <ActionButton url={`/api/finance/invoices/${inv.id}`} method="PATCH" body={{ status: "SENT" }}>
                        Send
                      </ActionButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
        <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
      </section>

      {canInvoice && (
        <section className={`${card} p-5`} aria-labelledby="new-invoice-heading">
          <h2 id="new-invoice-heading" className={`${H2} mb-4`}>New invoice</h2>
          <InvoiceForm students={students} feePlans={planRows} />
        </section>
      )}

      <section className={card} aria-labelledby="plans-heading">
        <div className="border-b border-line-soft px-5 py-4 dark:border-gray-700">
          <h2 id="plans-heading" className={H2}>Fee plans</h2>
        </div>
        {planRows.length === 0 ? (
          <p className="px-5 py-4 text-sm text-ink-2 dark:text-gray-300">No fee plans yet.</p>
        ) : (
          <ul className="divide-y divide-line-soft dark:divide-gray-700">
            {planRows.map((fp) => (
              <li key={fp.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5">
                <div className="min-w-[12rem] flex-1">
                  <div className="text-sm font-semibold text-ink dark:text-white">{fp.name}</div>
                  <div className="text-[13px] text-ink-2 dark:text-gray-300">
                    {money(fp.amount, fp.currency)} · {statusLabel(fp.frequency)} · {fp.invoiceCount} invoice{fp.invoiceCount === 1 ? "" : "s"}
                    {fp.description ? ` · ${fp.description}` : ""}
                  </div>
                </div>
                <span className={statusClass(fp.status)}>{statusLabel(fp.status)}</span>
                {canManagePlans && (
                  <>
                    <EditFeePlan plan={fp} />
                    <ActionButton
                      url={`/api/finance/fee-plans/${fp.id}`}
                      method="PUT"
                      body={{ status: fp.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE" }}
                      confirmText={fp.status === "ACTIVE" ? `Archive "${fp.name}"? It can no longer be used for new invoices.` : undefined}
                    >
                      {fp.status === "ACTIVE" ? "Archive" : "Reactivate"}
                    </ActionButton>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
        {canManagePlans && (
          <div className="border-t border-line-soft px-5 py-4 dark:border-gray-700">
            <h3 className="mb-3 text-sm font-semibold text-ink dark:text-white">New fee plan</h3>
            <FeePlanForm />
          </div>
        )}
      </section>
    </ListPage>
  );
}
