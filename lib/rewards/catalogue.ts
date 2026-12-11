// @featuretrace:awards-catalogue — AUD-ui-3: the rules for a centre's prizes (what a valid prize is, whose catalogue a user sees).
// Layer: domain
// Data flow: POST/PATCH /api/v1/awards → parseAward → Award; routes and the catalogue page → catalogueWhere (centre-scoped)
// Related: app/api/v1/awards/route.ts, app/api/v1/awards/[id]/route.ts
//          app/dashboard/supervisor/rewards/catalogue/page.tsx, components/rewards/AwardForm.tsx
// Tests: tests/api/awards-catalogue.test.ts
import type { AwardType, Prisma, Role } from "@prisma/client";

export const NAME_MAX = 80;
export const DESCRIPTION_MAX = 500;
export const COST_MAX = 100_000;
export const STOCK_MAX = 100_000;
const URL_MAX = 500;

export const AWARD_TYPE_LABEL: Record<AwardType, string> = {
  GIFT: "Gift",
  STICKER: "Sticker",
  COURSE_UNLOCK: "Course unlock",
  CUSTOM: "Other",
};

export type AwardFields = Pick<Prisma.AwardUncheckedCreateInput, "name" | "description" | "awardType" | "xpCost" | "stockQuantity" | "imageUrl" | "isActive">;
export type NewAward = Pick<AwardFields, "name" | "xpCost" | "awardType"> & Partial<AwardFields>;
type Failed = { ok: false; error: string };

const isInt = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);
const blank = (v: unknown) => v === null || (typeof v === "string" && !v.trim());

/**
 * A prize from a request body. `partial` (PATCH) keeps only the fields sent; a new prize needs a name, a cost and a type.
 * Only the fields below are ever taken, so a `centreId` in the body can't move a prize to another centre.
 */
export function parseAward(body: unknown, partial: false): { ok: true; value: NewAward } | Failed;
export function parseAward(body: unknown, partial: true): { ok: true; value: Partial<AwardFields> } | Failed;
export function parseAward(body: unknown, partial: boolean): { ok: true; value: Partial<AwardFields> } | Failed {
  if (body === null || typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "Send the prize as JSON" };
  const b = body as Record<string, unknown>;
  const v: Partial<AwardFields> = {};

  if (b.name !== undefined || !partial) {
    const name = typeof b.name === "string" ? b.name.trim() : "";
    if (!name) return { ok: false, error: "Give the prize a name" };
    if (name.length > NAME_MAX) return { ok: false, error: `Keep the name under ${NAME_MAX} characters` };
    v.name = name;
  }
  if (b.xpCost !== undefined || !partial) {
    if (!isInt(b.xpCost) || b.xpCost < 1 || b.xpCost > COST_MAX) return { ok: false, error: `Points must be a whole number from 1 to ${COST_MAX}` };
    v.xpCost = b.xpCost;
  }
  if (b.awardType !== undefined || !partial) {
    if (typeof b.awardType !== "string" || !(b.awardType in AWARD_TYPE_LABEL)) return { ok: false, error: "Pick a kind of prize" };
    v.awardType = b.awardType as AwardType;
  }
  if (b.stockQuantity !== undefined) {
    if (b.stockQuantity !== null && (!isInt(b.stockQuantity) || b.stockQuantity < 0 || b.stockQuantity > STOCK_MAX)) {
      return { ok: false, error: "Stock must be a whole number, 0 or more (leave it empty for unlimited)" };
    }
    v.stockQuantity = b.stockQuantity;
  }
  if (b.description !== undefined) {
    if (!blank(b.description) && typeof b.description !== "string") return { ok: false, error: "The description must be text" };
    const d = blank(b.description) ? null : (b.description as string).trim();
    if (d && d.length > DESCRIPTION_MAX) return { ok: false, error: `Keep the description under ${DESCRIPTION_MAX} characters` };
    v.description = d;
  }
  if (b.imageUrl !== undefined) {
    const u = blank(b.imageUrl) ? null : b.imageUrl;
    if (u !== null && (typeof u !== "string" || u.length > URL_MAX || !/^https:\/\/\S+$/.test(u.trim()))) {
      return { ok: false, error: "The picture must be an https:// link" };
    }
    v.imageUrl = u === null ? null : (u as string).trim();
  }
  if (b.isActive !== undefined) {
    if (typeof b.isActive !== "boolean") return { ok: false, error: "isActive must be true or false" };
    v.isActive = b.isActive;
  }
  if (partial && Object.keys(v).length === 0) return { ok: false, error: "Nothing to change" };
  return { ok: true, value: v };
}

/** Whose prizes a user may read or change: their own centre's; a super admin every centre's. */
export function catalogueWhere(user: { role: Role | string; centerId: string | null }): Prisma.AwardWhereInput {
  return user.role === "SUPER_ADMIN" ? {} : { centreId: user.centerId ?? "" };
}
