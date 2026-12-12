// @featuretrace:fee-plans — AUD-security-9 (A-L4): what a fee plan create or edit may contain.
// Layer: domain
// Data flow: POST/PUT /api/finance/fee-plans → parseFeePlan → FeePlan (centre-scoped)
// Related: app/api/finance/fee-plans/route.ts
//          app/api/finance/fee-plans/[id]/route.ts
//          app/api/finance/_lib/shared.ts (feePlanIdsInCentre)
// Tests: tests/api/aud-security-9-helpers.test.ts, tests/api/aud-security-9-routes.test.ts
import { BillingFrequency, FeePlanStatus, Prisma } from "@prisma/client";
import { isOneOf } from "@/lib/academic/route-helpers";

export type FeePlanFields = {
  name?: string;
  description?: string | null;
  amount?: Prisma.Decimal;
  currency?: string;
  frequency?: BillingFrequency;
  status?: FeePlanStatus;
  applicableCourses?: string[] | null;
  applicableClasses?: string[] | null;
};

export type FeePlanParse = { ok: true; data: FeePlanFields } | { ok: false; error: string };

const MAX_IDS = 200;

function idList(value: unknown): string[] | null | undefined | false {
  if (value === undefined || value === null) return value;
  if (!Array.isArray(value) || value.length > MAX_IDS || !value.every((v) => typeof v === "string" && v.length > 0 && v.length <= 64)) return false;
  return [...new Set(value as string[])];
}

/** `partial` = an edit: only the fields sent are checked and returned. A create needs name, amount and frequency. */
export function parseFeePlan(body: Record<string, unknown>, partial: boolean): FeePlanParse {
  const data: FeePlanFields = {};
  const has = (k: string) => body[k] !== undefined;

  if (has("name") || !partial) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 120) return { ok: false, error: "Name is required (at most 120 characters)" };
    data.name = name;
  }
  const description = body.description;
  if (description !== undefined) {
    if (description !== null && (typeof description !== "string" || description.length > 1000)) return { ok: false, error: "Description can be at most 1000 characters" };
    data.description = description?.trim() || null;
  }

  if (has("amount") || !partial) {
    let amount: Prisma.Decimal | null = null;
    try {
      if (typeof body.amount === "number" || typeof body.amount === "string") amount = new Prisma.Decimal(body.amount);
    } catch {
      amount = null;
    }
    if (!amount || !amount.isFinite() || amount.lte(0) || amount.decimalPlaces() > 2 || amount.gte(100_000_000)) {
      return { ok: false, error: "Amount must be more than 0, with at most 2 decimal places" };
    }
    data.amount = amount;
  }
  if (has("currency")) {
    const currency = body.currency;
    if (typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency)) return { ok: false, error: "Currency must be a 3-letter code, like AUD" };
    data.currency = currency;
  }
  if (has("frequency") || !partial) {
    const frequency = body.frequency;
    if (!isOneOf(BillingFrequency, frequency)) return { ok: false, error: "Invalid frequency" };
    data.frequency = frequency;
  }
  if (has("status")) {
    const status = body.status;
    if (!isOneOf(FeePlanStatus, status)) return { ok: false, error: "Invalid status" };
    data.status = status;
  }
  for (const key of ["applicableCourses", "applicableClasses"] as const) {
    const ids = idList(body[key]);
    if (ids === false) return { ok: false, error: `${key} must be a list of ids` };
    if (ids !== undefined) data[key] = ids;
  }
  return { ok: true, data };
}

/** The checked fields as a Prisma write: JSON id lists stored as JSON, a cleared list as SQL NULL. */
type IdsWrite = string[] | typeof Prisma.DbNull | undefined;
export function feePlanWrite(data: FeePlanFields): Omit<FeePlanFields, "applicableCourses" | "applicableClasses"> & { applicableCourses?: IdsWrite; applicableClasses?: IdsWrite } {
  const { applicableCourses, applicableClasses, ...rest } = data;
  const json = (ids: string[] | null | undefined): IdsWrite => (ids === undefined ? undefined : ids === null ? Prisma.DbNull : ids);
  return { ...rest, applicableCourses: json(applicableCourses), applicableClasses: json(applicableClasses) };
}
