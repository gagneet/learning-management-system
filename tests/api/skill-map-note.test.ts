// @featuretrace:skill-map — AUD-ui-7: All Courses says English and Maths F–10 live in the Skill Map, linked for the roles that can open it.
// Layer: test
// Related: components/curriculum/SkillMapNote.tsx
//          app/admin/courses/page.tsx
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SkillMapNote } from "@/components/curriculum/SkillMapNote";
import { TERMS } from "@/lib/curriculum/terms";

const html = (role: string) => renderToStaticMarkup(h(SkillMapNote, { role }));

describe("SkillMapNote (AUD-ui-7)", () => {
  it("super admin: links to the editable Skill Map", () => {
    const out = html("SUPER_ADMIN");
    expect(out).toContain('href="/admin/skill-map"');
    expect(out).not.toContain('href="/dashboard/tutor/skill-map"');
    expect(out).toContain(TERMS.map);
    expect(out).toMatch(/English and Maths/);
  });

  it.each(["CENTER_ADMIN", "CENTER_SUPERVISOR"])("%s: links to the read-only Skill Map (the admin one would redirect)", (role) => {
    const out = html(role);
    expect(out).toContain('href="/dashboard/tutor/skill-map"');
    expect(out).not.toContain('href="/admin/skill-map"');
  });

  it("every role gets Assessment Levels for level lessons and Level Tests", () => {
    for (const role of ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"]) {
      expect(html(role)).toContain('href="/admin/assessments"');
      expect(html(role)).toContain(TERMS.levelTest);
    }
  });
});
