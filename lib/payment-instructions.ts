// @featuretrace:payment-instructions — WF-12: how families pay their invoices, set in Centre Settings until an online payment
//                                      provider is chosen: bank transfer, BPAY, or at the centre. The invoice number is the reference.
// Layer: domain
// Data flow: Centre Settings form → PUT /api/academic/centre-settings/payment → Center.settings.payment → readPaymentInstructions
//            → parent invoice page (howToPay) and the overview's button (payLabel) (centre-scoped)
// Related: app/api/academic/centre-settings/payment/route.ts
//          components/PaymentInstructionsForm.tsx
//          app/dashboard/parent/payments/[id]/page.tsx
//          app/dashboard/parent/page.tsx
// Tests: tests/api/payment-instructions.test.ts
//
// Pure (no Prisma), so the settings form can import it.

export interface PaymentInstructions {
  /** Bank transfer: all three or none. */
  accountName: string;
  /** "062-000". */
  bsb: string;
  accountNumber: string;
  /** BPAY biller code; the invoice number is the customer reference. */
  bpayBillerCode: string;
  /** Free text, e.g. "Card or cash at reception, Mon–Fri 3–6 pm." */
  reception: string;
}

export const EMPTY_PAYMENT_INSTRUCTIONS: PaymentInstructions = { accountName: "", bsb: "", accountNumber: "", bpayBillerCode: "", reception: "" };
const KEYS = Object.keys(EMPTY_PAYMENT_INSTRUCTIONS) as (keyof PaymentInstructions)[];

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

/** The centre's instructions from Center.settings.payment; anything missing or not a string reads as not set. */
export function readPaymentInstructions(centreSettings: unknown): PaymentInstructions {
  const p = asRecord(asRecord(centreSettings)?.payment) ?? {};
  return Object.fromEntries(KEYS.map((k) => [k, typeof p[k] === "string" ? (p[k] as string) : ""])) as unknown as PaymentInstructions;
}

const hasBank = (p: PaymentInstructions): boolean => Boolean(p.accountName && p.bsb && p.accountNumber);

export const hasPaymentInstructions = (p: PaymentInstructions): boolean => hasBank(p) || Boolean(p.bpayBillerCode || p.reception);

/** The parent's button: "Pay now" only when the invoice says how to pay. */
export const payLabel = (p: PaymentInstructions): "Pay now" | "View invoice" => (hasPaymentInstructions(p) ? "Pay now" : "View invoice");

export type ParseResult = { ok: true; value: PaymentInstructions } | { ok: false; error: string };

/** Validates the settings form. Empty strings clear a method. */
export function parsePaymentInstructionsInput(input: unknown): ParseResult {
  const r = asRecord(input);
  if (!r) return { ok: false, error: "Send the payment details as an object" };
  const v = { ...EMPTY_PAYMENT_INSTRUCTIONS };
  for (const k of KEYS) {
    const raw = r[k] ?? "";
    if (typeof raw !== "string") return { ok: false, error: `${k} must be text` };
    v[k] = raw.trim();
  }
  if (v.accountName.length > 80) return { ok: false, error: "The account name can be up to 80 characters" };
  if (v.reception.length > 300) return { ok: false, error: "The note about paying at the centre can be up to 300 characters" };
  const bank = [v.accountName, v.bsb, v.accountNumber];
  if (bank.some(Boolean) && !bank.every(Boolean)) return { ok: false, error: "For bank transfer, fill in the account name, BSB and account number" };
  if (v.bsb) {
    const digits = v.bsb.replace(/[\s-]/g, "");
    if (!/^\d{6}$/.test(digits)) return { ok: false, error: "The BSB is 6 digits, like 062-000" };
    v.bsb = `${digits.slice(0, 3)}-${digits.slice(3)}`;
  }
  if (v.accountNumber) {
    v.accountNumber = v.accountNumber.replace(/[\s-]/g, "");
    if (!/^\d{4,10}$/.test(v.accountNumber)) return { ok: false, error: "The account number is 4 to 10 digits" };
  }
  if (v.bpayBillerCode && !/^\d{4,10}$/.test(v.bpayBillerCode)) return { ok: false, error: "The BPAY biller code is 4 to 10 digits" };
  return { ok: true, value: v };
}

export interface WayToPay {
  method: string;
  lines: { label: string; value: string }[];
}

/** Each way to pay this invoice, with the invoice number as the reference. Empty when the centre has set none. */
export function howToPay(p: PaymentInstructions, invoiceNumber: string): WayToPay[] {
  const ways: WayToPay[] = [];
  if (hasBank(p)) {
    ways.push({
      method: "Bank transfer",
      lines: [
        { label: "Account name", value: p.accountName },
        { label: "BSB", value: p.bsb },
        { label: "Account number", value: p.accountNumber },
        { label: "Reference", value: invoiceNumber },
      ],
    });
  }
  if (p.bpayBillerCode) {
    ways.push({ method: "BPAY", lines: [{ label: "Biller code", value: p.bpayBillerCode }, { label: "Reference", value: invoiceNumber }] });
  }
  if (p.reception) ways.push({ method: "Pay at the centre", lines: [{ label: "", value: p.reception }, { label: "Quote", value: invoiceNumber }] });
  return ways;
}
