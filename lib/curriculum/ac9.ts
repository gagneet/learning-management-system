// @featuretrace:skill-map — Official Australian Curriculum v9.0 content descriptions, by code.
// Layer: domain
// Data flow: ac9-content.json → describeCode / isKnownCode / codeSpan → skill map data, tutor Skill Map page (global)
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

/** True for a Version 9.0 content description code the Skill Map uses (Mathematics and English F–10; the Science and Technologies codes band steps cite). */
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

/**
 * The school years a code covers: one year for English, Mathematics and Science (AC9S4U01 = Year 4); two for
 * Technologies, which ACARA writes for bands (AC9TDE4P01 = Years 3–4; F is Foundation alone). Null for other shapes.
 */
export function codeSpan(code: string): { from: number; to: number } | null {
  const m = /^AC9(E|M|S|TDE|TDI)(F|\d{1,2})[A-Z]{1,2}\d{2}$/.exec(code);
  if (!m) return null;
  const year = m[2] === "F" ? 0 : Number(m[2]);
  return { from: m[1].startsWith("TD") && year > 0 ? year - 1 : year, to: year };
}
