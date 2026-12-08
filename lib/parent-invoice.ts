// @featuretrace:payment-instructions — One invoice for a parent: only their own children's, never a draft; amounts as numbers.
// Layer: service
// Data flow: app/dashboard/parent/payments/[id]/page.tsx → loadParentInvoice (parent's children → Invoice + its centre's settings)
// Related: lib/payment-instructions.ts
//          app/dashboard/parent/payments/[id]/page.tsx
// Tests: tests/api/payment-instructions.test.ts
import type { InvoiceStatus, PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface ParentInvoice {
  id: string;
  number: string;
  status: InvoiceStatus;
  childName: string;
  issueDate: Date;
  dueDate: Date;
  total: number;
  paid: number;
  balance: number;
  items: { id: string; description: string; quantity: number; amount: number }[];
  payments: { id: string; amount: number; method: PaymentMethod; date: Date; reference: string | null }[];
  /** R2-3: approved refunds (they already came off `paid`), so receipts − refunds = paid so far. */
  refunds: { id: string; amount: number; date: Date }[];
  centreSettings: unknown;
  timeZone: string | null;
}

/** The invoice if it belongs to one of this parent's children and has been issued; null otherwise (the page answers 404). */
export async function loadParentInvoice(parentId: string, invoiceId: string): Promise<ParentInvoice | null> {
  const children = await prisma.user.findMany({ where: { parentId, role: "STUDENT" }, select: { id: true, name: true } });
  if (children.length === 0) return null;
  const inv = await prisma.invoice.findFirst({
    where: { id: invoiceId, status: { not: "DRAFT" }, studentId: { in: children.map((c) => c.id) } },
    select: {
      id: true,
      invoiceNumber: true,
      status: true,
      issueDate: true,
      dueDate: true,
      total: true,
      paidAmount: true,
      balance: true,
      studentId: true,
      lineItems: { orderBy: { order: "asc" }, select: { id: true, description: true, quantity: true, amount: true } },
      payments: {
        orderBy: { paymentDate: "desc" },
        select: {
          id: true, amount: true, method: true, paymentDate: true, reference: true,
          refunds: { where: { status: { in: ["APPROVED", "PROCESSED"] } }, select: { id: true, amount: true, approvedAt: true, processedDate: true, createdAt: true } },
        },
      },
      centre: { select: { settings: true, timezone: true } },
    },
  });
  if (!inv) return null;
  return {
    id: inv.id,
    number: inv.invoiceNumber,
    status: inv.status,
    childName: children.find((c) => c.id === inv.studentId)?.name ?? "Your child",
    issueDate: inv.issueDate,
    dueDate: inv.dueDate,
    // Decimal → number before anything renders
    total: inv.total.toNumber(),
    paid: inv.paidAmount.toNumber(),
    balance: inv.balance.toNumber(),
    items: inv.lineItems.map((l) => ({ id: l.id, description: l.description, quantity: l.quantity, amount: l.amount.toNumber() })),
    payments: inv.payments.map((p) => ({ id: p.id, amount: p.amount.toNumber(), method: p.method, date: p.paymentDate, reference: p.reference })),
    refunds: inv.payments.flatMap((p) => p.refunds.map((r) => ({ id: r.id, amount: r.amount.toNumber(), date: r.processedDate ?? r.approvedAt ?? r.createdAt }))),
    centreSettings: inv.centre.settings,
    timeZone: inv.centre.timezone,
  };
}
