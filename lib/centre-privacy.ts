// @featuretrace:centre-privacy — Centre-level privacy choices (an organisation decision, not a code default).
// Layer: service
// Data flow: Center.settings.privacy → readPrivacySettings → help-request routes (parents) / admin settings page
// Related: app/api/academic/centre-settings/privacy/route.ts, app/api/academic/help-requests/route.ts
import { prisma } from "@/lib/prisma";

export interface PrivacySettings {
  /** Parents may read their own child's help requests. Default off (docs/research/ux-cards-lists-touch.md, D2). */
  parentsSeeHelpRequests: boolean;
}

export const DEFAULT_PRIVACY_SETTINGS: Readonly<PrivacySettings> = Object.freeze({ parentsSeeHelpRequests: false });

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

export function readPrivacySettings(centreSettings: unknown): PrivacySettings {
  const raw = asRecord(asRecord(centreSettings)?.privacy) ?? {};
  return {
    parentsSeeHelpRequests:
      typeof raw.parentsSeeHelpRequests === "boolean" ? raw.parentsSeeHelpRequests : DEFAULT_PRIVACY_SETTINGS.parentsSeeHelpRequests,
  };
}

export function parsePrivacySettingsInput(input: unknown): { ok: true; value: PrivacySettings } | { ok: false; error: string } {
  const body = asRecord(input);
  if (!body || typeof body.parentsSeeHelpRequests !== "boolean") {
    return { ok: false, error: "parentsSeeHelpRequests must be true or false" };
  }
  return { ok: true, value: { parentsSeeHelpRequests: body.parentsSeeHelpRequests } };
}

export async function privacyFor(centreId: string | null | undefined): Promise<PrivacySettings> {
  if (!centreId) return { ...DEFAULT_PRIVACY_SETTINGS };
  const centre = await prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } });
  return readPrivacySettings(centre?.settings ?? null);
}
