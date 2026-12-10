// @featuretrace:lesson-plans — LP-4: the paper lesson pack (worksheet in three tiers, answer key, tutor plan) and who may print the answers.
// Layer: test
// Data flow: tests → packWorksheet · LessonPackView · Skill Map page (pack=) (global)
// Related: lib/curriculum/paper-pack.ts
//          components/curriculum/LessonPackView.tsx
//          app/dashboard/tutor/skill-map/page.tsx
import type { Mock } from "vitest";
import { createElement as h, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ALL_STEPS } from "@/lib/curriculum";
import { PLATFORM_PLANS } from "@/lib/curriculum/plans";
import { codeOf, questionKey, type StepDef } from "@/lib/curriculum/skill-map";
import { packWorksheet, PACK_MAX, PACK_MIN } from "@/lib/curriculum/paper-pack";
import { TERMS } from "@/lib/curriculum/terms";
import type { LessonPlan } from "@/lib/curriculum/lesson-plan";
import LessonPackView from "@/components/curriculum/LessonPackView";
import { auth } from "@/lib/auth";
import SkillMapPage from "@/app/dashboard/tutor/skill-map/page";

vi.mock("next/navigation", () => ({ redirect: vi.fn((to: string) => { throw new Error(`REDIRECT ${to}`); }) }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { skillStep: { findMany: vi.fn().mockResolvedValue([]) }, ageAssessmentLesson: { findMany: vi.fn().mockResolvedValue([]) } } }));
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => h("a", { href, ...rest }, children) }));

const step = (code: string): StepDef => ALL_STEPS.find((s) => codeOf(s) === code)!;
const MATHS = "MA-PV-1A";
const all = (tiers: ReturnType<typeof packWorksheet>) => tiers.flatMap((t) => t.questions);
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");

describe("packWorksheet", () => {
  it("has three tiers in order and 10–15 questions in all, for every Year 1 plan", () => {
    for (const [code, plan] of Object.entries(PLATFORM_PLANS)) {
      const tiers = packWorksheet(plan, step(code), 4);
      expect(tiers.map((t) => t.title)).toEqual([TERMS.packTier.gettingThere, TERMS.packTier.onTrack, TERMS.packTier.stretch]);
      const n = all(tiers).length;
      expect(n, code).toBeGreaterThanOrEqual(PACK_MIN);
      expect(n, code).toBeLessThanOrEqual(PACK_MAX);
    }
  });

  it("takes the plan's guided and independent items first, then the step's questions", () => {
    const plan = PLATFORM_PLANS[MATHS];
    const [getting, onTrack] = packWorksheet(plan, step(MATHS), 4);
    expect(getting.questions[0].prompt).toBe(plan.guided.items![0].prompt);
    expect(onTrack.questions[0].prompt).toBe(plan.independent.items![0].prompt);
  });

  it("Maths: new numbers on request (another variant), same numbers for the same variant", () => {
    const plan = PLATFORM_PLANS[MATHS];
    const generated = (v: number) => packWorksheet(plan, step(MATHS), v).flatMap((t) => t.questions.map((q) => q.prompt));
    expect(generated(4)).toEqual(generated(4));
    expect(generated(5)).not.toEqual(generated(4));
  });

  it("edge: English steps with fixed questions repeat nothing within one sheet", () => {
    for (const code of Object.keys(PLATFORM_PLANS).filter((c) => c.startsWith("EN-"))) {
      const prompts = all(packWorksheet(PLATFORM_PLANS[code], step(code), 4)).map((q) => questionKey(q.prompt, q.options));
      expect(new Set(prompts).size, code).toBe(prompts.length);
    }
  });

  it("edge: a plan with no independent items still makes a sheet", () => {
    const plan: LessonPlan = { ...PLATFORM_PLANS[MATHS], independent: { title: "On your own", steps: ["Draw it."] } };
    const tiers = packWorksheet(plan, step(MATHS), 4);
    expect(all(tiers).length).toBeGreaterThanOrEqual(PACK_MIN);
  });
});

describe("LessonPackView", () => {
  const render = async (withKey: boolean, code = MATHS) =>
    renderToStaticMarkup(await LessonPackView({ step: step(code), plan: PLATFORM_PLANS[code], withKey, variant: 4, back: "/dashboard/tutor/skill-map?subject=MATHEMATICS&year=1" }));

  it("positive: the answer copy has the plan, three tiers and the key; the QR names the step", async () => {
    const html = await render(true);
    const t = text(html);
    expect(t).toContain(PLATFORM_PLANS[MATHS].objective);
    for (const tier of Object.values(TERMS.packTier)) expect(t).toContain(tier);
    expect(t).toContain(PLATFORM_PLANS[MATHS].guided.items![0].answer);
    expect(html).toContain("<svg");
    expect(html).toContain(`data-qr="AL:SHEET:${MATHS}"`);
  });

  it("negative: the student copy has no answers and no plan", async () => {
    const t = text(await render(false));
    const plan = PLATFORM_PLANS[MATHS];
    expect(t).not.toContain(plan.guided.items![0].answer);
    expect(t).not.toContain(plan.support!);
    expect(t).toContain("Name:");
  });

  it("Foundation–Year 2 prints large, with room to write", async () => {
    expect(await render(false)).toContain("text-lg");
  });

  it("English: the reading passage the plan names is on the sheet", async () => {
    const code = Object.keys(PLATFORM_PLANS).find((c) => PLATFORM_PLANS[c].passageStep)!;
    const passage = step(PLATFORM_PLANS[code].passageStep!).passage!;
    expect(text(await render(false, code))).toContain(text(passage).slice(0, 40));
  });
});

describe("Skill Map page, pack", () => {
  const open = (role: string, query: Record<string, string>) => {
    (auth as unknown as Mock).mockResolvedValue({ user: { id: "u1", role, centerId: "cA" } });
    return SkillMapPage({ searchParams: Promise.resolve(query) });
  };

  it.each(["STUDENT", "PARENT"])("negative: %s never gets the answer copy (or any of the pack)", async (role) => {
    await expect(open(role, { subject: "MATHEMATICS", year: "1", pack: MATHS, key: "1" })).rejects.toThrow("REDIRECT /dashboard");
  });

  it("a tutor gets the pack: the answer copy, the step's plan, the numbers asked for", async () => {
    const tree = await open("TEACHER", { subject: "MATHEMATICS", year: "1", pack: MATHS, key: "1", v: "7" });
    const found: unknown[] = [];
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (isValidElement(node)) {
        if (node.type === LessonPackView) found.push(node.props);
        walk((node.props as { children?: unknown }).children);
      }
    };
    walk(tree);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ withKey: true, variant: 7, plan: PLATFORM_PLANS[MATHS] });
  });
});
