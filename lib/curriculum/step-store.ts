// @featuretrace:skill-map — Steps as edited by the platform admin: the code-defined step with its stored title, goal, codes and on/off switch.
// Layer: service
// Data flow: SkillStep rows (title, goal, curriculumCodes, isActive) over lib/curriculum steps → tutor Skill Map, admin Skill Map; validateStepEdit ← PATCH /api/v1/skill-steps/[code] (global)
// Related: app/api/v1/skill-steps/[code]/route.ts
//          app/admin/skill-map/page.tsx
//          app/dashboard/tutor/skill-map/page.tsx
// Tests: tests/api/skill-steps.test.ts
import { prisma } from "@/lib/prisma";
import { codeYear, isKnownCode } from "./ac9";
import { ALL_STEPS } from "./index";
import { codeOf, type StepDef } from "./skill-map";

export interface StepOverride {
  title: string;
  goal: string;
  codes: string[];
  isActive: boolean;
}

/** A code-defined step with the admin's stored wording applied. Questions always come from code. */
export function applyOverride(step: StepDef, o: StepOverride | undefined): StepDef & { isActive: boolean } {
  return o ? { ...step, title: o.title, goal: o.goal, codes: o.codes.length ? o.codes : step.codes, isActive: o.isActive } : { ...step, isActive: true };
}

/** Every step with stored edits applied; inactive steps included (callers filter). Falls back to code when nothing is stored. */
export async function effectiveSteps(): Promise<(StepDef & { isActive: boolean })[]> {
  const rows = await prisma.skillStep.findMany({ select: { code: true, title: true, goal: true, curriculumCodes: true, isActive: true } });
  const byCode = new Map(rows.map((r) => [r.code, { title: r.title, goal: r.goal, codes: r.curriculumCodes, isActive: r.isActive }]));
  return ALL_STEPS.map((s) => applyOverride(s, byCode.get(codeOf(s))));
}

export interface StepEdit {
  title?: string;
  goal?: string;
  curriculumCodes?: string[];
  isActive?: boolean;
}

const clean = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim().length >= 3 && v.trim().length <= max ? v.trim() : null);

/**
 * Checks an admin's edit to a step. Returns the fields to save, or an error message. A step keeps at least one
 * curriculum code, every code must be a real v9.0 code for the step's own year and subject, and nothing else on a
 * step (its code, year, topic, order, questions) can be changed here.
 */
export function validateStepEdit(step: StepDef, body: unknown): StepEdit | string {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Send the fields to change";
  const b = body as Record<string, unknown>;
  const edit: StepEdit = {};
  if ("title" in b) {
    const title = clean(b.title, 120);
    if (!title) return "Title must be 3 to 120 characters";
    edit.title = title;
  }
  if ("goal" in b) {
    const goal = clean(b.goal, 300);
    if (!goal) return "Goal must be 3 to 300 characters";
    edit.goal = goal;
  }
  if ("curriculumCodes" in b) {
    if (!Array.isArray(b.curriculumCodes) || b.curriculumCodes.length === 0 || b.curriculumCodes.length > 6) return "Give one to six curriculum codes";
    // Anything that is not a non-blank string is refused outright, never dropped: a typo must not quietly remove a code.
    if (!b.curriculumCodes.every((c) => typeof c === "string" && c.trim() !== "")) return "Every curriculum code must be text, such as AC9M4N03";
    const codes = [...new Set((b.curriculumCodes as string[]).map((c) => c.trim().toUpperCase()))];
    const prefix = step.subject === "ENGLISH" ? "AC9E" : "AC9M";
    for (const c of codes) {
      if (!isKnownCode(c)) return `${c} is not an Australian Curriculum v9.0 code`;
      if (!c.startsWith(prefix) || codeYear(c) !== step.year) return `${c} is not a code for this step's year and subject`;
    }
    edit.curriculumCodes = codes;
  }
  if ("isActive" in b) {
    if (typeof b.isActive !== "boolean") return "isActive must be true or false";
    edit.isActive = b.isActive;
  }
  return Object.keys(edit).length ? edit : "Nothing to change";
}
