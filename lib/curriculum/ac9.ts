// @featuretrace:skill-map — Official Australian Curriculum v9.0 content descriptions, by code.
// Layer: domain
// Data flow: ac9-content.json → describeCode / isKnownCode → skill map data, tutor Skill Map page (global)
// Related: lib/curriculum/ac9-content.json
//          lib/curriculum/skill-map.ts
// Tests: tests/api/skill-map.test.ts
import content from "./ac9-content.json";

/** The curriculum version every code in the skill map is checked against. */
export const CURRICULUM_VERSION = "AC9.0";

/**
 * Attribution required by ACARA's CC BY 4.0 licence; show it wherever a content description is displayed.
 * The descriptions are unmodified; lesson and exercise content is AetherLearn's own.
 */
export const AC9_ATTRIBUTION =
  "Content descriptions © Australian Curriculum, Assessment and Reporting Authority (ACARA) 2010 to present, " +
  "Australian Curriculum Version 9.0 (australiancurriculum.edu.au), used unmodified under CC BY 4.0. " +
  "ACARA does not endorse this product.";

const DESCRIPTIONS: Readonly<Record<string, string>> = content.descriptions;

/** True for a Version 9.0 Mathematics or English F–10 content description code. */
export function isKnownCode(code: string): boolean {
  return Object.hasOwn(DESCRIPTIONS, code);
}

/** ACARA's wording for a code, or null for a code this version doesn't have. */
export function describeCode(code: string): string | null {
  return DESCRIPTIONS[code] ?? null;
}

/** "F" or "1".."10" from a code such as AC9MFN01 or AC9E10LY08; null when the code isn't in that form. */
export function codeYear(code: string): number | null {
  const m = /^AC9[EM](F|\d{1,2})[A-Z]{1,2}\d{2}$/.exec(code);
  if (!m) return null;
  return m[1] === "F" ? 0 : Number(m[1]);
}
