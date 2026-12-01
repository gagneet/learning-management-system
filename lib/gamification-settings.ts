// @featuretrace:gamification — Centre switch for rewards (XP, levels, badges) and the prize shop.
// Layer: service
// Data flow: Center.settings.gamification → readGamificationSettings → pages hide rewards / award routes refuse
// Related: app/api/academic/centre-settings/gamification/route.ts, app/admin/settings/page.tsx
import { prisma } from "@/lib/prisma";

export interface GamificationSettings {
  /** Rewards are shown and can be awarded. Off: hidden from students and parents; XP still accrues silently. */
  enabled: boolean;
  /** Students may spend XP on centre prizes. Research default: off (docs/research/gamification-young-learners.md rule 20). */
  prizeShop: boolean;
}

export const DEFAULT_GAMIFICATION_SETTINGS: Readonly<GamificationSettings> = Object.freeze({ enabled: true, prizeShop: false });

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

/** Reads `Center.settings.gamification`, falling back to defaults. The shop is never open while rewards are off. */
export function readGamificationSettings(centreSettings: unknown): GamificationSettings {
  const raw = asRecord(asRecord(centreSettings)?.gamification) ?? {};
  const enabled = typeof raw.enabled === "boolean" ? raw.enabled : DEFAULT_GAMIFICATION_SETTINGS.enabled;
  const prizeShop = typeof raw.prizeShop === "boolean" ? raw.prizeShop : DEFAULT_GAMIFICATION_SETTINGS.prizeShop;
  return { enabled, prizeShop: enabled && prizeShop };
}

export type GamificationSettingsParse = { ok: true; value: GamificationSettings } | { ok: false; error: string };

export function parseGamificationSettingsInput(input: unknown): GamificationSettingsParse {
  const body = asRecord(input);
  if (!body || typeof body.enabled !== "boolean" || typeof body.prizeShop !== "boolean") {
    return { ok: false, error: "enabled and prizeShop must both be true or false" };
  }
  return { ok: true, value: { enabled: body.enabled, prizeShop: body.prizeShop } };
}

/** The switch for one centre (no centre: defaults). */
export async function gamificationFor(centreId: string | null | undefined): Promise<GamificationSettings> {
  if (!centreId) return { ...DEFAULT_GAMIFICATION_SETTINGS };
  const centre = await prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } });
  return readGamificationSettings(centre?.settings ?? null);
}
