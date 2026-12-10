// @featuretrace:lesson-plans — LP-5: the lesson plan editor shows every LessonPlan field, and the Quick Check wording only when there is one.
// Layer: test
// Data flow: tests → components/curriculum/LessonPlanEditor.tsx (centre-scoped)
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import LessonPlanEditor from "@/components/curriculum/LessonPlanEditor";
import { PLAN } from "./lesson-plan.fixture";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));

const render = (quickCheck: string[] | null) =>
  renderToStaticMarkup(h(LessonPlanEditor, { action: "/x", method: "PUT", submitLabel: "Save lesson", doneMessage: "Saved.", title: "Add within 20", plan: PLAN, quickCheck }));

describe("LessonPlanEditor", () => {
  it("shows the plan's fields filled in, with add/remove rows", () => {
    const html = render(["3 + 4 = ?"]);
    for (const text of ["Lesson title", "Success criteria", "Vocabulary", "Warm-up", "Worked examples", "Fast finisher", "Resources", "Save lesson", PLAN.objective, PLAN.teach.workedExamples[0].problem, PLAN.support!]) {
      expect(html).toContain(text.replace(/"/g, "&quot;"));
    }
    expect(html).toContain("Quick Check wording");
    expect(html).toContain("3 + 4 = ?");
  });

  it("no Quick Check wording section when the lesson has none to reword", () => {
    expect(render(null)).not.toContain("Quick Check wording");
  });
});
