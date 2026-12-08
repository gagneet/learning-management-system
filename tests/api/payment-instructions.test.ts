// @featuretrace:payment-instructions — WF-12: how families pay (bank transfer, BPAY, reception) from Centre Settings, shown on
// the parent's invoice with the invoice number as the reference; no instructions → "View invoice", never "Pay now".
// Layer: test
// Data flow: tests → lib/payment-instructions, PUT/GET centre-settings/payment, loadParentInvoice, parent invoice page,
//            ParentDashboardView (centre-scoped)
// Related: lib/payment-instructions.ts
//          lib/parent-invoice.ts
//          app/api/academic/centre-settings/payment/route.ts
//          app/dashboard/parent/payments/[id]/page.tsx
//          app/dashboard/parent/ParentDashboardView.tsx
import type { Mock } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { auditUpdate } from "@/lib/audit";
import {
  hasPaymentInstructions,
  howToPay,
  parsePaymentInstructionsInput,
  payLabel,
  readPaymentInstructions,
} from "@/lib/payment-instructions";
import { loadParentInvoice } from "@/lib/parent-invoice";
import { GET, PUT } from "@/app/api/academic/centre-settings/payment/route";
import ParentInvoicePage from "@/app/dashboard/parent/payments/[id]/page";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn() }));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT ${to}`);
  }),
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    center: { findUnique: vi.fn(), update: vi.fn() },
    user: { findMany: vi.fn() },
    invoice: { findFirst: vi.fn() },
  },
}));

const db = prisma as unknown as { center: Record<"findUnique" | "update", Mock>; user: { findMany: Mock }; invoice: { findFirst: Mock } };
const asUser = (role: string, id = "u1", centerId = "c1") => (auth as Mock).mockResolvedValue({ user: { id, role, centerId, name: "U" } });
const put = (body: unknown) => PUT(new NextRequest("http://x/api/academic/centre-settings/payment", { method: "PUT", body: JSON.stringify(body) }));
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

const FULL = { accountName: "Bright Minds Tutoring", bsb: "062000", accountNumber: "12345678", bpayBillerCode: "123456", reception: "Card or cash at reception, Mon–Fri 3–6 pm." };

beforeEach(() => {
  vi.clearAllMocks();
  db.center.findUnique.mockResolvedValue({ settings: { supervisorCanSeeMoney: true }, timezone: "Australia/Sydney" });
});

describe("payment instructions (pure)", () => {
  it("none set by default, and nothing to pay with", () => {
    const none = readPaymentInstructions(null);
    expect(hasPaymentInstructions(none)).toBe(false);
    expect(howToPay(none, "INV-1")).toEqual([]);
    expect(payLabel(none)).toBe("View invoice");
  });

  it("parses, tidies the BSB, and needs the whole bank account or none of it", () => {
    const ok = parsePaymentInstructionsInput(FULL);
    expect(ok).toEqual({ ok: true, value: { ...FULL, bsb: "062-000" } });
    expect(parsePaymentInstructionsInput({ ...FULL, bsb: "12" }).ok).toBe(false);
    expect(parsePaymentInstructionsInput({ ...FULL, accountNumber: "" }).ok).toBe(false);
    expect(parsePaymentInstructionsInput({ ...FULL, bpayBillerCode: "12ab" }).ok).toBe(false);
    expect(parsePaymentInstructionsInput({ accountName: "", bsb: "", accountNumber: "", bpayBillerCode: "", reception: "" })).toMatchObject({ ok: true });
    expect(parsePaymentInstructionsInput(null).ok).toBe(false);
  });

  it("each way to pay uses the invoice number as the reference", () => {
    const ways = howToPay(readPaymentInstructions({ payment: { ...FULL, bsb: "062-000" } }), "INV-202612-007");
    expect(ways.map((w) => w.method)).toEqual(["Bank transfer", "BPAY", "Pay at the centre"]);
    expect(ways[0].lines).toContainEqual({ label: "Reference", value: "INV-202612-007" });
    expect(ways[1].lines).toEqual([
      { label: "Biller code", value: "123456" },
      { label: "Reference", value: "INV-202612-007" },
    ]);
    expect(payLabel(readPaymentInstructions({ payment: { ...FULL, bsb: "062-000" } }))).toBe("Pay now");
  });

  it("reception only still counts as instructions", () => {
    const p = readPaymentInstructions({ payment: { reception: "Pay at reception." } });
    expect(hasPaymentInstructions(p)).toBe(true);
    expect(howToPay(p, "INV-1").map((w) => w.method)).toEqual(["Pay at the centre"]);
  });
});

describe("GET/PUT /api/academic/centre-settings/payment", () => {
  it("only a centre admin (centre settings permission) may read or change them", async () => {
    asUser("TEACHER");
    expect((await GET()).status).toBe(403);
    expect((await put(FULL)).status).toBe(403);
    asUser("PARENT");
    expect((await put(FULL)).status).toBe(403);
  });

  it("saves into Center.settings.payment, keeping other settings, audited", async () => {
    asUser("CENTER_ADMIN");
    const res = await put(FULL);
    expect(res.status).toBe(200);
    expect(db.center.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { settings: { supervisorCanSeeMoney: true, payment: { ...FULL, bsb: "062-000" } } },
    });
    expect(auditUpdate).toHaveBeenCalledWith("u1", "U", "CENTER_ADMIN", "CenterSettings", "c1", expect.anything(), { payment: { ...FULL, bsb: "062-000" } }, "c1", undefined);
  });

  it("400 on a bad BSB; a centreId in the body is refused", async () => {
    asUser("CENTER_ADMIN");
    expect((await put({ ...FULL, bsb: "1" })).status).toBe(400);
    expect((await put({ ...FULL, centreId: "other" })).status).toBe(403);
    expect(db.center.update).not.toHaveBeenCalled();
  });
});

const INVOICE = {
  id: "inv1",
  invoiceNumber: "INV-202612-007",
  status: "PARTIAL",
  issueDate: new Date("2026-12-01T00:00:00Z"),
  dueDate: new Date("2026-12-15T00:00:00Z"),
  total: { toNumber: () => 250 },
  paidAmount: { toNumber: () => 100 },
  balance: { toNumber: () => 150 },
  studentId: "kid1",
  lineItems: [{ id: "l1", description: "Weekly tutoring", quantity: 1, amount: { toNumber: () => 250 } }],
  payments: [{ id: "p1", amount: { toNumber: () => 100 }, method: "CARD", paymentDate: new Date("2026-12-02T00:00:00Z"), reference: null, refunds: [] }],
  centre: { settings: { payment: { ...FULL, bsb: "062-000" } }, timezone: "Australia/Sydney" },
};

describe("loadParentInvoice", () => {
  it("another family's invoice is not found (only this parent's children, never drafts)", async () => {
    db.user.findMany.mockResolvedValue([{ id: "kid1", name: "Jane Johnson" }]);
    db.invoice.findFirst.mockResolvedValue(null);
    expect(await loadParentInvoice("parent1", "theirs")).toBeNull();
    expect(db.invoice.findFirst.mock.calls[0][0].where).toEqual({ id: "theirs", status: { not: "DRAFT" }, studentId: { in: ["kid1"] } });
  });

  it("a parent with no children never queries invoices", async () => {
    db.user.findMany.mockResolvedValue([]);
    expect(await loadParentInvoice("parent1", "inv1")).toBeNull();
    expect(db.invoice.findFirst).not.toHaveBeenCalled();
  });
});

describe("parent invoice page", () => {
  const open = (id: string) => ParentInvoicePage({ params: Promise.resolve({ id }) });

  it("another family's invoice is a 404", async () => {
    asUser("PARENT", "parent1");
    db.user.findMany.mockResolvedValue([{ id: "kid1", name: "Jane Johnson" }]);
    db.invoice.findFirst.mockResolvedValue(null);
    await expect(open("theirs")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("part-paid: asks for the balance, with the invoice number as the reference", async () => {
    asUser("PARENT", "parent1");
    db.user.findMany.mockResolvedValue([{ id: "kid1", name: "Jane Johnson" }]);
    db.invoice.findFirst.mockResolvedValue(INVOICE);
    const t = text(renderToStaticMarkup(await open("inv1")));
    expect(t).toContain("To pay $150.00");
    expect(t).toContain("Bank transfer");
    expect(t).toContain("BSB 062-000");
    expect(t).toContain("Reference INV-202612-007");
    expect(t).toContain("Paid so far $100.00");
  });

  it("no instructions: no Pay wording, just the invoice and a word to contact the centre", async () => {
    asUser("PARENT", "parent1");
    db.user.findMany.mockResolvedValue([{ id: "kid1", name: "Jane Johnson" }]);
    db.invoice.findFirst.mockResolvedValue({ ...INVOICE, centre: { settings: {}, timezone: "Australia/Sydney" } });
    const t = text(renderToStaticMarkup(await open("inv1")));
    expect(t).not.toMatch(/Pay now|How to pay/);
    expect(t).toContain("Ask the centre how to pay");
  });

  it("R2-3: a refund is shown under receipts and the page adds up (receipts − refunds = paid so far)", async () => {
    asUser("PARENT", "parent1");
    db.user.findMany.mockResolvedValue([{ id: "kid1", name: "Jane Johnson" }]);
    db.invoice.findFirst.mockResolvedValue({
      ...INVOICE,
      paidAmount: { toNumber: () => 150 },
      balance: { toNumber: () => 100 },
      payments: [{
        id: "p1", amount: { toNumber: () => 250 }, method: "CARD", paymentDate: new Date("2026-12-02T00:00:00Z"), reference: null,
        refunds: [{ id: "r1", amount: { toNumber: () => 100 }, approvedAt: new Date("2026-12-03T00:00:00Z"), processedDate: null, createdAt: new Date("2026-12-03T00:00:00Z") }],
      }],
    });
    const t = text(renderToStaticMarkup(await open("inv1")));
    expect(t).toContain("$250.00");
    expect(t).toMatch(/Refund.*−\$100\.00/);
    expect(t).toContain("Paid so far $150.00");
    expect(db.invoice.findFirst.mock.calls[0][0].select.payments.select.refunds.where).toEqual({ status: { in: ["APPROVED", "PROCESSED"] } });
  });

  it("R2-3: past its due day it reads 'Was due' and 'Part paid · overdue'", async () => {
    asUser("PARENT", "parent1");
    db.user.findMany.mockResolvedValue([{ id: "kid1", name: "Jane Johnson" }]);
    db.invoice.findFirst.mockResolvedValue({ ...INVOICE, dueDate: new Date("2026-01-15T00:00:00Z") });
    const t = text(renderToStaticMarkup(await open("inv1")));
    expect(t).toContain("Was due");
    expect(t).toContain("Part paid · overdue");
  });

  it("not a parent → away", async () => {
    asUser("TEACHER");
    await expect(open("inv1")).rejects.toThrow("REDIRECT /dashboard");
  });
});
