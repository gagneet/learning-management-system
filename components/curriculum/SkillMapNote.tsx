// @featuretrace:skill-map — AUD-ui-7: All Courses says English and Maths F–10 live in the Skill Map, not in courses, and links there.
// Layer: frontend
// Data flow: session role → which Skill Map page the role can open (/admin/skill-map super admin, /dashboard/tutor/skill-map other staff) (global)
// Related: app/admin/courses/page.tsx
//          app/admin/skill-map/page.tsx
//          app/dashboard/tutor/skill-map/page.tsx
// Tests: tests/api/skill-map-note.test.ts
import Link from "next/link";
import { Banner } from "@/components/ui/Banner";
import { TERMS } from "@/lib/curriculum/terms";

/** Shown only on All Courses, whose guard admits SUPER_ADMIN, CENTER_ADMIN and CENTER_SUPERVISOR: all can open a Skill Map. */
export function SkillMapNote({ role }: { role: string }) {
  // Same rule as the pages' guards: /admin/skill-map (edit) is super admin only; every other admin opens the staff view.
  const href = role === "SUPER_ADMIN" ? "/admin/skill-map" : "/dashboard/tutor/skill-map";
  return (
    <Banner
      tone="info"
      testId="skill-map-note"
      action={<Link href={href} className="inline-flex min-h-11 items-center">Open the {TERMS.map}</Link>}
    >
      English and Maths from Foundation to Year 10 are not courses: they are in the {TERMS.map}.
      {" "}Level lessons and {TERMS.levelTest}s are under <Link href="/admin/assessments" className="font-semibold underline underline-offset-4">Assessment Levels</Link>.
    </Banner>
  );
}
