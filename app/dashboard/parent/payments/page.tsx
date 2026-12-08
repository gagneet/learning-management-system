// @featuretrace:list-toolkit — Parent billing (template B): the selected child's issued invoices, status filter in the URL (UX-7a),
// each invoice opening to its items and payment receipts. One child's invoices, so no paging.
// @featuretrace:payment-instructions — Each invoice links to its own page: "Pay now" (how to pay) when owing and the centre
//                                      has set payment instructions, otherwise "View invoice".
// Layer: frontend
// Data flow: auth (PARENT) → children → selectedChild(al_child cookie) → that child's invoices (Decimal → .toNumber()) → rows, each linking to its invoice page (centre-scoped)
// Related: lib/parent-child.ts, lib/finance/display.ts, components/finance/format.ts
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { InvoiceStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CHILD_COOKIE, selectedChild } from "@/lib/parent-child";
import { invoiceDisplay, isOverdue, outstandingTotal, UNPAID_STATUSES } from "@/lib/finance/display";
import { dayRangeInZone } from "@/lib/academic/timezone";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { payLabel, readPaymentInstructions } from "@/lib/payment-instructions";
import { money, num, shortDate, statusClass, statusLabel, td, th } from "@/components/finance/format";
import { ListPage, PageBody } from "@/components/templates";
import { Segmented } from "@/components/ui/Segmented";
import { StatTile } from "@/components/ui/Card";
import EmptyState from "@/components/list/EmptyState";

const BASE = "/dashboard/parent/payments";
const SHOW = {
  all: { label: "All", statuses: null },
  owing: { label: "To pay", statuses: [...UNPAID_STATUSES] },
  paid: { label: "Paid", statuses: ["PAID"] },
} satisfies Record<string, { label: string; statuses: InvoiceStatus[] | null }>;
type Show = keyof typeof SHOW;
const OWING = new Set<InvoiceStatus>(UNPAID_STATUSES);
const CAPTION = "mb-1 text-left font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400";
const ROWS = "[&_tr]:border-t [&_tr]:border-line-soft dark:[&_tr]:border-gray-700";

export default async function ParentPaymentsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "PARENT") redirect("/dashboard");
  const tz = await centreTimezone(user.centerId);
  // R2-3: overdue by the centre's day
  const todayStart = dayRangeInZone(new Date(), tz).start;
  const { show: raw } = await searchParams;
  const show: Show = raw && raw in SHOW ? (raw as Show) : "all";
  const statuses: readonly InvoiceStatus[] | null = SHOW[show].statuses;

  const [children, jar, centre] = await Promise.all([
    prisma.user.findMany({ where: { parentId: user.id, role: "STUDENT" }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    cookies(),
    prisma.center.findUnique({ where: { id: user.centerId }, select: { settings: true } }),
  ]);
  const payAction = payLabel(readPaymentInstructions(centre?.settings ?? null));
  const child = selectedChild(
    children.map((c) => ({ id: c.id, name: c.name ?? "Your child" })),
    jar.get(CHILD_COOKIE)?.value,
  );

  if (!child) {
    return (
      <PageBody audience="student">
        <h1 className="text-[30px] font-semibold tracking-[-0.02em] text-ink dark:text-white">Payments</h1>
        <p className="text-ink-2 dark:text-gray-300">No children are linked to your account.</p>
      </PageBody>
    );
  }

  // Only this parent's selected child (checked against their children above), and only issued invoices (not drafts).
  const account = await prisma.studentAccount.findUnique({
    where: { studentId: child.id },
    select: {
      invoices: {
        where: { status: { not: "DRAFT" } },
        orderBy: { issueDate: "desc" },
        include: {
          lineItems: { orderBy: { order: "asc" }, select: { id: true, description: true, quantity: true, amount: true } },
          payments: { orderBy: { paymentDate: "desc" }, select: { id: true, amount: true, method: true, paymentDate: true, reference: true } },
        },
      },
    },
  });

  // Decimal → number before anything renders.
  const all = (account?.invoices ?? []).map((i) => ({
    id: i.id,
    number: i.invoiceNumber,
    status: i.status,
    issueDate: i.issueDate,
    dueDate: i.dueDate,
    total: i.total.toNumber(),
    balance: i.balance.toNumber(),
    items: i.lineItems.map((l) => ({ id: l.id, description: l.description, quantity: l.quantity, amount: l.amount.toNumber() })),
    payments: i.payments.map((p) => ({ id: p.id, amount: p.amount.toNumber(), method: p.method, date: p.paymentDate, reference: p.reference })),
  })).map((i) => ({ ...i, display: invoiceDisplay(i, todayStart), late: isOverdue(i, todayStart) }));
  const invoices = statuses ? all.filter((i) => statuses.includes(i.status)) : all;
  // Outstanding = what is owed on issued invoices, whatever the filter.
  const outstanding = outstandingTotal(all);
  const nextDue = all
    .filter((i) => OWING.has(i.status) && i.balance > 0)
    .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())[0];
  const first = child.name.split(" ")[0] || child.name;

  return (
    <ListPage
      audience="student"
      eyebrow={child.name}
      title="Payments"
      description={`Invoices for ${first} and what has been paid. Open an invoice to see its items and receipts.`}
      toolbar={
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div data-testid="outstanding">
              <StatTile label="Outstanding" value={money(outstanding)} delta={outstanding > 0 ? "Across all issued invoices" : "Nothing to pay"} />
            </div>
            {nextDue && (
              <StatTile
                label="Next payment due"
                value={shortDate(nextDue.dueDate, tz)}
                delta={`${money(nextDue.balance)} on ${nextDue.number}${nextDue.late ? " · overdue" : ""}`}
                tone={nextDue.late ? "warning" : "default"}
              />
            )}
          </div>
          <nav aria-label="Show invoices">
            <Segmented
              label="Show invoices"
              value={show}
              options={(Object.keys(SHOW) as Show[]).map((k) => ({ value: k, label: SHOW[k].label, href: k === "all" ? BASE : `${BASE}?show=${k}` }))}
            />
          </nav>
        </div>
      }
    >
      {invoices.length === 0 ? (
        <EmptyState filtered={all.length > 0} clearHref={BASE} none={`No invoices for ${first} yet.`} />
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Invoices">
          {invoices.map((inv) => (
            <li key={inv.id} className="rounded-card-student border border-line bg-white dark:border-gray-700 dark:bg-gray-800">
              <details>
                <summary className="grid min-h-11 cursor-pointer grid-cols-2 items-center gap-x-4 gap-y-1 rounded-card-student px-5 py-4 text-[13px] text-ink-2 hover:bg-paper sm:grid-cols-[minmax(8rem,1fr)_repeat(4,auto)_7rem] dark:text-gray-300 dark:hover:bg-gray-700">
                  <span className="font-mono text-sm font-semibold text-ink dark:text-white">{inv.number}</span>
                  <span>Issued {shortDate(inv.issueDate, tz)}</span>
                  <span>Due {shortDate(inv.dueDate, tz)}</span>
                  <span className="tabular-nums">Total {money(inv.total)}</span>
                  <span className="tabular-nums">
                    Balance <strong className="text-ink dark:text-white">{money(inv.balance)}</strong>
                  </span>
                  <span className="sm:justify-self-end">
                    <span data-testid="invoice-status" className={statusClass(inv.display.key)}>{inv.display.label}</span>
                  </span>
                </summary>
                <div className="border-t border-line-soft px-5 pt-4 dark:border-gray-700">
                  <Link
                    href={`${BASE}/${inv.id}`}
                    className="inline-flex min-h-11 items-center rounded-xl bg-ink px-4 text-sm font-medium text-white hover:bg-[#0F151E] dark:bg-white dark:text-ink dark:hover:bg-gray-100"
                  >
                    {OWING.has(inv.status) && inv.balance > 0 ? payAction : "View invoice"}
                    <span className="sr-only"> {inv.number}</span>
                  </Link>
                </div>
                <div className="grid gap-6 px-5 py-4 md:grid-cols-2">
                  <table className="w-full">
                    <caption className={CAPTION}>Items</caption>
                    <thead>
                      <tr><th scope="col" className={th}>Description</th><th scope="col" className={th}>Qty</th><th scope="col" className={`${th} ${num}`}>Amount</th></tr>
                    </thead>
                    <tbody className={ROWS}>
                      {inv.items.map((l) => (
                        <tr key={l.id}>
                          <td className={td}>{l.description}</td>
                          <td className={td}>{l.quantity}</td>
                          <td className={`${td} ${num}`}>{money(l.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <table className="w-full">
                    <caption className={CAPTION}>Receipts</caption>
                    <thead>
                      <tr><th scope="col" className={th}>Date</th><th scope="col" className={th}>Method</th><th scope="col" className={`${th} ${num}`}>Amount</th></tr>
                    </thead>
                    <tbody className={ROWS}>
                      {inv.payments.length === 0 && <tr><td className={td} colSpan={3}>No payments yet.</td></tr>}
                      {inv.payments.map((p) => (
                        <tr key={p.id}>
                          <td className={td}>
                            {shortDate(p.date, tz)}
                            {p.reference && <span className="block font-mono text-[11px] text-ink-3 dark:text-gray-400">Ref {p.reference}</span>}
                          </td>
                          <td className={td}>{statusLabel(p.method)}</td>
                          <td className={`${td} ${num}`}>{money(p.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </ListPage>
  );
}
