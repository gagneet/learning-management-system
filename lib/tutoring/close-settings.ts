// @featuretrace:session-close-settings — WF-3: how long a tutor may reopen an ended session, and how long a wrap-up stays outstanding.
// Layer: domain
// Data flow: PlatformSetting "sessionClose" (organisation) + Center.settings.sessionClose (override, never above it) → closeSettingsFor → wrap-up route, run-sheet (global + centre-scoped)
// Related: app/api/academic/platform-settings/session-close/route.ts
//          app/api/academic/centre-settings/session-close/route.ts
//          components/tutoring/SessionCloseSettingsForm.tsx
//          lib/tutoring/wrap-up.ts
// Table: PlatformSetting, Center
// Tests: tests/api/close-settings.test.ts
import { prisma } from "@/lib/prisma";

export interface CloseSettings {
  /** Minutes after a session ends in which its tutor may reopen it (WF-3c). */
  reopenMinutes: number;
  /** Days after a session ends in which its tutor may still save the wrap-up; until then it shows as outstanding. */
  wrapUpDays: number;
}
export type CloseKey = keyof CloseSettings;

export const PLATFORM_KEY = "sessionClose";
/** Product decisions 1 and 2 (2026-12-08). */
export const DEFAULT_CLOSE_SETTINGS: Readonly<CloseSettings> = Object.freeze({ reopenMinutes: 5, wrapUpDays: 7 });
export const CLOSE_LIMITS: Readonly<Record<CloseKey, { min: number; max: number; unit: string }>> = Object.freeze({
  reopenMinutes: { min: 1, max: 60, unit: "minutes" },
  wrapUpDays: { min: 1, max: 30, unit: "days" },
});
const KEYS: CloseKey[] = ["reopenMinutes", "wrapUpDays"];

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
const inRange = (k: CloseKey, v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= CLOSE_LIMITS[k].min && v <= CLOSE_LIMITS[k].max;

/** The organisation's values (`PlatformSetting.value`), defaults for anything missing or out of range. */
export function readOrgCloseSettings(value: unknown): CloseSettings {
  const raw = asRecord(value) ?? {};
  return {
    reopenMinutes: inRange("reopenMinutes", raw.reopenMinutes) ? raw.reopenMinutes : DEFAULT_CLOSE_SETTINGS.reopenMinutes,
    wrapUpDays: inRange("wrapUpDays", raw.wrapUpDays) ? raw.wrapUpDays : DEFAULT_CLOSE_SETTINGS.wrapUpDays,
  };
}

/** The centre's own values from `Center.settings.sessionClose`; a key left out uses the organisation's. */
export function readCentreOverride(centreSettings: unknown): Partial<CloseSettings> {
  const raw = asRecord(asRecord(centreSettings)?.sessionClose) ?? {};
  return Object.fromEntries(KEYS.filter((k) => inRange(k, raw[k])).map((k) => [k, raw[k]]));
}

/** A centre may shorten the organisation's values, never lengthen them (capped here too, in case the organisation lowered its own later). */
export function effectiveCloseSettings(org: CloseSettings, override: Partial<CloseSettings>): CloseSettings {
  return {
    reopenMinutes: Math.min(override.reopenMinutes ?? org.reopenMinutes, org.reopenMinutes),
    wrapUpDays: Math.min(override.wrapUpDays ?? org.wrapUpDays, org.wrapUpDays),
  };
}

type Parse<T> = { ok: true; value: T } | { ok: false; error: string };
const rangeError = (k: CloseKey, max = CLOSE_LIMITS[k].max) =>
  `${k} must be a whole number of ${CLOSE_LIMITS[k].unit} from ${CLOSE_LIMITS[k].min} to ${max}`;

export function parseOrgCloseInput(input: unknown): Parse<CloseSettings> {
  const raw = asRecord(input) ?? {};
  for (const k of KEYS) if (!inRange(k, raw[k])) return { ok: false, error: rangeError(k) };
  return { ok: true, value: { reopenMinutes: raw.reopenMinutes as number, wrapUpDays: raw.wrapUpDays as number } };
}

/** Each key: null (use the organisation's) or 1 up to the organisation's value. Refused rather than capped, so the person sees the limit. */
export function parseCentreCloseInput(input: unknown, org: CloseSettings): Parse<Partial<CloseSettings>> {
  const raw = asRecord(input) ?? {};
  const value: Partial<CloseSettings> = {};
  for (const k of KEYS) {
    const v = raw[k];
    if (v === null || v === undefined) continue;
    if (!inRange(k, v) || v > org[k]) return { ok: false, error: rangeError(k, org[k]) };
    value[k] = v;
  }
  return { ok: true, value };
}

export async function orgCloseSettings(): Promise<CloseSettings> {
  const row = await prisma.platformSetting.findUnique({ where: { key: PLATFORM_KEY }, select: { value: true } });
  return readOrgCloseSettings(row?.value ?? null);
}

/** What applies in one centre. */
export async function closeSettingsFor(centreId: string): Promise<CloseSettings> {
  const [org, centre] = await Promise.all([
    orgCloseSettings(),
    prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } }),
  ]);
  return effectiveCloseSettings(org, readCentreOverride(centre?.settings ?? null));
}
