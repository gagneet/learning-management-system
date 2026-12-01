// @featuretrace:tutoring-capacity — Owner of group-size rules: centre settings, session capacity, >6 warning.
// Layer: domain
// Data flow: Center.settings.tutoring + Session.maxStudents → effectiveCapacity → enrolment routes (centre-scoped)
// Related: app/api/academic/sessions/[sessionId]/students/route.ts
//          app/api/academic/sessions/manage/route.ts
//          app/api/academic/centre-settings/route.ts
// Table: Center, Session
// Tests: tests/api/tutoring-capacity.test.ts

/** Platform-wide hard ceiling for any tutoring group (product decision 2026-12-01). */
export const GROUP_SIZE_CEILING = 25;
/** Evidence for Learning: small-group tuition loses effect above 6–7 students. Above this, warn. */
export const EFFECTIVE_GROUP_SIZE = 6;
const LESSON_MINUTES_MIN = 15;
const LESSON_MINUTES_MAX = 240;

export type GroupSizeWarning = "GROUP_ABOVE_EFFECTIVE_SIZE";

export const GROUP_SIZE_WARNING_TEXT: Record<GroupSizeWarning, string> = {
  GROUP_ABOVE_EFFECTIVE_SIZE: `Groups larger than ${EFFECTIVE_GROUP_SIZE} students are not effective: research shows small-group tuition loses most of its benefit above 6–7 students.`,
};

export interface TutoringSettings {
  defaultGroupSize: number;
  maxGroupSize: number;
  lessonMinutes: number;
}

export const DEFAULT_TUTORING_SETTINGS: Readonly<TutoringSettings> = Object.freeze({
  defaultGroupSize: 5,
  maxGroupSize: GROUP_SIZE_CEILING,
  lessonMinutes: 60,
});

const isPositiveInt = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 1;
const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));
const asRecord = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

/** Reads `Center.settings.tutoring`, falling back to defaults and clamping to the ceiling. */
export function readTutoringSettings(centreSettings: unknown): TutoringSettings {
  const raw = asRecord(asRecord(centreSettings)?.tutoring) ?? {};
  const maxGroupSize = isPositiveInt(raw.maxGroupSize)
    ? Math.min(raw.maxGroupSize, GROUP_SIZE_CEILING)
    : DEFAULT_TUTORING_SETTINGS.maxGroupSize;
  const defaultGroupSize = Math.min(
    isPositiveInt(raw.defaultGroupSize) ? raw.defaultGroupSize : DEFAULT_TUTORING_SETTINGS.defaultGroupSize,
    maxGroupSize,
  );
  const lessonMinutes =
    isPositiveInt(raw.lessonMinutes) && raw.lessonMinutes >= LESSON_MINUTES_MIN && raw.lessonMinutes <= LESSON_MINUTES_MAX
      ? raw.lessonMinutes
      : DEFAULT_TUTORING_SETTINGS.lessonMinutes;
  return { defaultGroupSize, maxGroupSize, lessonMinutes };
}

export function groupSizeWarnings(size: number): GroupSizeWarning[] {
  return size > EFFECTIVE_GROUP_SIZE ? ["GROUP_ABOVE_EFFECTIVE_SIZE"] : [];
}

export type ParseResult =
  | { ok: true; value: TutoringSettings; warnings: GroupSizeWarning[] }
  | { ok: false; error: string };

/** Validates an admin's settings update. Rejects rather than clamps: the admin must see the limit. */
export function parseTutoringSettingsInput(input: unknown): ParseResult {
  const raw = asRecord(input);
  if (!raw) return { ok: false, error: "Settings must be an object" };
  const { defaultGroupSize, maxGroupSize, lessonMinutes } = raw;
  if (!isPositiveInt(maxGroupSize) || maxGroupSize > GROUP_SIZE_CEILING) {
    return { ok: false, error: `maxGroupSize must be a whole number from 1 to ${GROUP_SIZE_CEILING}` };
  }
  if (!isPositiveInt(defaultGroupSize) || defaultGroupSize > maxGroupSize) {
    return { ok: false, error: "defaultGroupSize must be a whole number from 1 to maxGroupSize" };
  }
  if (!isPositiveInt(lessonMinutes) || lessonMinutes < LESSON_MINUTES_MIN || lessonMinutes > LESSON_MINUTES_MAX) {
    return { ok: false, error: `lessonMinutes must be from ${LESSON_MINUTES_MIN} to ${LESSON_MINUTES_MAX}` };
  }
  return {
    ok: true,
    value: { defaultGroupSize, maxGroupSize, lessonMinutes },
    warnings: groupSizeWarnings(defaultGroupSize),
  };
}

export type GroupSizeResult = { ok: true; value: number; warnings: GroupSizeWarning[] } | { ok: false; error: string };

/** Validates a group size from a request (cohort capacity, session override). Missing → centre default. */
export function parseGroupSizeInput(input: unknown, settings: TutoringSettings): GroupSizeResult {
  if (input === undefined || input === null) {
    return { ok: true, value: settings.defaultGroupSize, warnings: groupSizeWarnings(settings.defaultGroupSize) };
  }
  if (!isPositiveInt(input) || input > settings.maxGroupSize) {
    return { ok: false, error: `Group size must be a whole number from 1 to ${settings.maxGroupSize}` };
  }
  return { ok: true, value: input, warnings: groupSizeWarnings(input) };
}

/** Capacity of one session: its override if set, else the centre default; always within 1..centre max. */
export function effectiveCapacity(settings: TutoringSettings, sessionOverride: number | null | undefined): number {
  const wanted = sessionOverride ?? settings.defaultGroupSize;
  return clamp(wanted, 1, settings.maxGroupSize);
}

export type CapacityCheck = { ok: true } | { ok: false; capacity: number; available: number };

export function checkCapacity(args: { current: number; adding: number; capacity: number }): CapacityCheck {
  const available = Math.max(0, args.capacity - args.current);
  return args.adding <= available ? { ok: true } : { ok: false, capacity: args.capacity, available };
}

export function capacityErrorMessage(check: Extract<CapacityCheck, { ok: false }>): string {
  return `Session is full: capacity ${check.capacity}, ${check.available} place(s) left`;
}
