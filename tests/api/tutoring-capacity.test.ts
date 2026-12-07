// @featuretrace:tutoring-capacity — Rules for configurable group size (TC-1).
// Layer: test
// Data flow: lib/tutoring/capacity.ts pure rules (centre-scoped)
// Related: lib/tutoring/capacity.ts
//          tasks/archive/tutoring-core/TASKS.md
import {
  DEFAULT_TUTORING_SETTINGS,
  EFFECTIVE_GROUP_SIZE,
  GROUP_SIZE_CEILING,
  checkCapacity,
  effectiveCapacity,
  groupSizeWarnings,
  parseGroupSizeInput,
  parseTutoringSettingsInput,
  readTutoringSettings,
} from "@/lib/tutoring/capacity";

describe("TC-1 group size rules", () => {
  it("caps groups at 25 and warns above 6 (product decision 2026-12-01)", () => {
    expect(GROUP_SIZE_CEILING).toBe(25);
    expect(EFFECTIVE_GROUP_SIZE).toBe(6);
  });

  describe("readTutoringSettings", () => {
    it("returns defaults when the centre has no settings", () => {
      expect(readTutoringSettings(null)).toEqual(DEFAULT_TUTORING_SETTINGS);
      expect(readTutoringSettings({ branding: true })).toEqual(DEFAULT_TUTORING_SETTINGS);
      expect(DEFAULT_TUTORING_SETTINGS).toEqual({ defaultGroupSize: 5, maxGroupSize: 25, lessonMinutes: 60 });
    });

    it("reads stored values and clamps anything stored above the ceiling", () => {
      expect(readTutoringSettings({ tutoring: { defaultGroupSize: 8, maxGroupSize: 12, lessonMinutes: 80 } }))
        .toEqual({ defaultGroupSize: 8, maxGroupSize: 12, lessonMinutes: 80 });
      expect(readTutoringSettings({ tutoring: { defaultGroupSize: 40, maxGroupSize: 99 } }))
        .toEqual({ defaultGroupSize: 25, maxGroupSize: 25, lessonMinutes: 60 });
    });

    it("never lets the default exceed the centre maximum", () => {
      expect(readTutoringSettings({ tutoring: { defaultGroupSize: 10, maxGroupSize: 4 } }).defaultGroupSize).toBe(4);
    });

    it("ignores malformed values", () => {
      expect(readTutoringSettings({ tutoring: { defaultGroupSize: "ten", maxGroupSize: -3, lessonMinutes: 0 } }))
        .toEqual(DEFAULT_TUTORING_SETTINGS);
    });
  });

  describe("parseTutoringSettingsInput", () => {
    it("accepts a valid update and warns when the default group is above 6", () => {
      const r = parseTutoringSettingsInput({ defaultGroupSize: 7, maxGroupSize: 10, lessonMinutes: 60 });
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(r.value).toEqual({ defaultGroupSize: 7, maxGroupSize: 10, lessonMinutes: 60 });
        expect(r.warnings).toEqual(["GROUP_ABOVE_EFFECTIVE_SIZE"]);
      }
    });

    it("does not warn at exactly 6", () => {
      const r = parseTutoringSettingsInput({ defaultGroupSize: 6, maxGroupSize: 6, lessonMinutes: 60 });
      expect(r.ok && r.warnings).toEqual([]);
    });

    it("rejects a maximum above 25, non-integers, a default above the max, and odd lesson lengths", () => {
      expect(parseTutoringSettingsInput({ defaultGroupSize: 5, maxGroupSize: 26, lessonMinutes: 60 }).ok).toBe(false);
      expect(parseTutoringSettingsInput({ defaultGroupSize: 5.5, maxGroupSize: 10, lessonMinutes: 60 }).ok).toBe(false);
      expect(parseTutoringSettingsInput({ defaultGroupSize: 11, maxGroupSize: 10, lessonMinutes: 60 }).ok).toBe(false);
      expect(parseTutoringSettingsInput({ defaultGroupSize: 5, maxGroupSize: 10, lessonMinutes: 5 }).ok).toBe(false);
      expect(parseTutoringSettingsInput({ defaultGroupSize: 5, maxGroupSize: 10, lessonMinutes: 241 }).ok).toBe(false);
      expect(parseTutoringSettingsInput(null).ok).toBe(false);
    });
  });

  describe("effectiveCapacity", () => {
    const settings = { defaultGroupSize: 5, maxGroupSize: 12, lessonMinutes: 60 };
    it("uses the centre default when the session has no override", () => {
      expect(effectiveCapacity(settings, null)).toBe(5);
    });
    it("uses the session override, clamped to the centre maximum", () => {
      expect(effectiveCapacity(settings, 9)).toBe(9);
      expect(effectiveCapacity(settings, 20)).toBe(12);
      expect(effectiveCapacity(settings, 0)).toBe(1);
    });
  });

  describe("groupSizeWarnings / checkCapacity", () => {
    it("warns only above 6", () => {
      expect(groupSizeWarnings(6)).toEqual([]);
      expect(groupSizeWarnings(7)).toEqual(["GROUP_ABOVE_EFFECTIVE_SIZE"]);
    });
    it("allows adding students up to capacity and refuses beyond it", () => {
      expect(checkCapacity({ current: 3, adding: 2, capacity: 5 })).toEqual({ ok: true });
      expect(checkCapacity({ current: 4, adding: 2, capacity: 5 })).toEqual({ ok: false, capacity: 5, available: 1 });
      expect(checkCapacity({ current: 5, adding: 1, capacity: 5 })).toEqual({ ok: false, capacity: 5, available: 0 });
    });
  });

  describe("parseGroupSizeInput (cohort capacity)", () => {
    const settings = { defaultGroupSize: 5, maxGroupSize: 12, lessonMinutes: 60 };
    it("defaults to the centre default when not given", () => {
      expect(parseGroupSizeInput(undefined, settings)).toEqual({ ok: true, value: 5, warnings: [] });
      expect(parseGroupSizeInput(null, settings)).toEqual({ ok: true, value: 5, warnings: [] });
    });
    it("accepts sizes up to the centre maximum and warns above 6", () => {
      expect(parseGroupSizeInput(12, settings)).toEqual({ ok: true, value: 12, warnings: ["GROUP_ABOVE_EFFECTIVE_SIZE"] });
    });
    it("rejects sizes above the centre maximum, below 1 and non-integers", () => {
      expect(parseGroupSizeInput(13, settings).ok).toBe(false);
      expect(parseGroupSizeInput(30, { ...settings, maxGroupSize: 25 }).ok).toBe(false);
      expect(parseGroupSizeInput(0, settings).ok).toBe(false);
      expect(parseGroupSizeInput("8", settings).ok).toBe(false);
    });
  });
});
