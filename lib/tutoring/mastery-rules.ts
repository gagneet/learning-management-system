// @featuretrace:mastery-rules — WF-3g (decision 3): pass mark and time factor for the wrap-up suggestion. Organisation band → centre value → per-student value.
// Layer: domain
// Data flow: PlatformSetting "masteryRules" (global) + Center.settings.masteryRules + AcademicProfile.masteryRules → masteryRulesFor → loadWrapUp → suggestOutcome (centre-scoped)
// Related: lib/tutoring/mastery-rules-db.ts (loading)
//          app/api/academic/platform-settings/mastery-rules/route.ts
//          app/api/academic/centre-settings/mastery-rules/route.ts
//          app/api/academic/students/[studentId]/mastery-rules/route.ts
//          components/tutoring/MasteryRulesForm.tsx
//          lib/tutoring/wrap-up.ts
//          tasks/archive/workflow/WF-3g-mastery-rules.md
// Table: PlatformSetting, Center, AcademicProfile
// Tests: tests/api/mastery-rules.test.ts
export interface MasteryRules {
  /** Score (%) at or above which Advance is suggested. */
  passMark: number;
  /** Computer work may take up to this many times its planned minutes and still be suggested for Advance. */
  timeFactor: number;
}
export type RuleKey = keyof MasteryRules;
export interface Band {
  min: number;
  max: number;
}
export type Bands = Record<RuleKey, Band>;

export const RULE_KEYS: readonly RuleKey[] = ["passMark", "timeFactor"];
export const PLATFORM_KEY = "masteryRules";
/** Absolute limits for anything stored; `step` is the precision (whole percent, tenths of a factor). */
export const RULE_LIMITS: Readonly<Record<RuleKey, Band & { step: number; unit: string }>> = Object.freeze({
  passMark: { min: 10, max: 100, step: 1, unit: "%" },
  timeFactor: { min: 0.5, max: 4, step: 0.1, unit: "×" },
});
/** The organisation's band: `min` is the standard every centre starts at, `max` the ceiling for centres and tutors. */
export const DEFAULT_ORG_RULES: Readonly<Bands> = Object.freeze({ passMark: { min: 80, max: 100 }, timeFactor: { min: 1.5, max: 2 } });
export const DEFAULT_RULES: Readonly<MasteryRules> = Object.freeze({ passMark: 80, timeFactor: 1.5 });
/** A centre may go this far below the organisation's minimum (decision 3: 20 %). */
const CENTRE_BELOW = 0.8;
/** A tutor may go this far either side of the centre's value for one student (decision 3: 50 %). */
const STUDENT_SPREAD = 0.5;

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
// Steps in integer units so 1.2 / 0.1 doesn't land on 11.999….
const units = (k: RuleKey, v: number) => v / RULE_LIMITS[k].step;
const fromUnits = (k: RuleKey, n: number) => Math.round(n * RULE_LIMITS[k].step * 10) / 10;
const ceilStep = (k: RuleKey, v: number) => fromUnits(k, Math.ceil(units(k, v) - 1e-9));
const floorStep = (k: RuleKey, v: number) => fromUnits(k, Math.floor(units(k, v) + 1e-9));
const onStep = (k: RuleKey, v: number) => Math.abs(units(k, v) - Math.round(units(k, v))) <= 1e-9;
const valid = (k: RuleKey, v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= RULE_LIMITS[k].min && v <= RULE_LIMITS[k].max && onStep(k, v);
const clamp = (v: number, b: Band) => Math.min(Math.max(v, b.min), b.max);

/** The organisation's bands from `PlatformSetting.value`; a rule missing, out of limits or with min > max uses the default. */
export function readOrgRules(value: unknown): Bands {
  const raw = asRecord(value) ?? {};
  const out = { ...DEFAULT_ORG_RULES };
  for (const k of RULE_KEYS) {
    const b = asRecord(raw[k]);
    if (b && valid(k, b.min) && valid(k, b.max) && b.min <= b.max) out[k] = { min: b.min, max: b.max };
  }
  return out;
}

/** A stored centre or student value (`{ passMark?, timeFactor? }`); anything malformed is left out, i.e. the level above applies. */
export function readOverride(value: unknown): Partial<MasteryRules> {
  const raw = asRecord(value) ?? {};
  return Object.fromEntries(RULE_KEYS.filter((k) => valid(k, raw[k])).map((k) => [k, raw[k]]));
}

function bands(f: (k: RuleKey) => Band): Bands {
  return { passMark: f("passMark"), timeFactor: f("timeFactor") };
}

/** What a centre may choose: 20 % below the organisation's minimum, up to its maximum. */
export function centreBand(org: Bands): Bands {
  return bands((k) => ({ min: Math.max(RULE_LIMITS[k].min, ceilStep(k, org[k].min * CENTRE_BELOW)), max: org[k].max }));
}

/** What a tutor may choose for one student: 50 % either side of the centre's value, never above the organisation's maximum. */
export function studentBand(org: Bands, centre: MasteryRules): Bands {
  return bands((k) => ({
    min: Math.max(RULE_LIMITS[k].min, ceilStep(k, centre[k] * (1 - STUDENT_SPREAD))),
    max: Math.min(org[k].max, floorStep(k, centre[k] * (1 + STUDENT_SPREAD))),
  }));
}

function effective(base: MasteryRules, own: Partial<MasteryRules>, band: Bands): MasteryRules {
  const pick = (k: RuleKey) => (own[k] === undefined ? base[k] : clamp(own[k], band[k]));
  return { passMark: pick("passMark"), timeFactor: pick("timeFactor") };
}

/** The centre's rules; a saved value outside today's band (the organisation tightened it) is clamped into it. */
export function centreRules(org: Bands, own: Partial<MasteryRules>): MasteryRules {
  return effective({ passMark: org.passMark.min, timeFactor: org.timeFactor.min }, own, centreBand(org));
}

/** One student's rules: the tutor's value if set (clamped to today's band), else the centre's. */
export function studentRules(org: Bands, centre: MasteryRules, own: Partial<MasteryRules>): MasteryRules {
  return effective(centre, own, studentBand(org, centre));
}

type Parse<T> = { ok: true; value: T } | { ok: false; error: string };
const fmt = (k: RuleKey, v: number) => (k === "passMark" ? `${v}%` : `${v}×`);
const NAME: Record<RuleKey, string> = { passMark: "Pass mark", timeFactor: "Time factor" };
const stepText = (k: RuleKey) => (k === "passMark" ? "a whole percentage" : "a number to one decimal place");

export function parseOrgInput(input: unknown): Parse<Bands> {
  const raw = asRecord(input) ?? {};
  const out = {} as Bands;
  for (const k of RULE_KEYS) {
    const b = asRecord(raw[k]);
    const L = RULE_LIMITS[k];
    if (!b || !valid(k, b.min) || !valid(k, b.max)) {
      return { ok: false, error: `${NAME[k]}: minimum and maximum must each be ${stepText(k)} from ${fmt(k, L.min)} to ${fmt(k, L.max)}` };
    }
    if (b.min > b.max) return { ok: false, error: `${NAME[k]}: the minimum is above the maximum` };
    out[k] = { min: b.min, max: b.max };
  }
  return { ok: true, value: out };
}

/** Each rule: null/absent (use the level above) or a value inside `band`. Refused rather than clamped, so the person sees the limit. */
export function parseOverrideInput(input: unknown, band: Bands): Parse<Partial<MasteryRules>> {
  const raw = asRecord(input) ?? {};
  const value: Partial<MasteryRules> = {};
  for (const k of RULE_KEYS) {
    const v = raw[k];
    if (v === null || v === undefined) continue;
    if (!valid(k, v) || v < band[k].min || v > band[k].max) {
      return { ok: false, error: `${NAME[k]} must be ${stepText(k)} from ${fmt(k, band[k].min)} to ${fmt(k, band[k].max)}` };
    }
    value[k] = v;
  }
  return { ok: true, value };
}
