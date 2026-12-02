// @featuretrace:tutor-resources — Assessment tools (template B): the centre's marking rubrics, and the ways to record an assessment.
// Layer: frontend
// Data flow: auth() → prisma.assessmentRubric (course in my centre) → table
// Related: app/dashboard/tutor/resources/page.tsx, app/dashboard/tutor/assessments/create/page.tsx, app/dashboard/tutor/assessment/page.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { Grid3x3, Plus } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import EmptyState from "@/components/list/EmptyState";
import { DataTable, ListPage, TD, TH } from "@/components/templates";
import { primaryButton, secondaryButton } from "@/components/templates/FormPage";
import { Chip } from "@/components/ui/Chip";

const word = (v: string) => v.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());

export default async function AssessmentToolsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!["TEACHER", "CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"].includes(user.role)) redirect("/dashboard");

  // Bounded by the centre's courses.
  const rubrics = await prisma.assessmentRubric.findMany({
    where: { course: { centerId: user.centerId } },
    select: { id: true, name: true, maxScore: true, exerciseType: true, isActive: true, course: { select: { title: true } }, gradeLevel: { select: { label: true } } },
    orderBy: [{ course: { title: "asc" } }, { name: "asc" }],
  });

  return (
    <ListPage
      eyebrow="Resources"
      title="Assessment Tools"
      description="Marking rubrics for your centre's courses. Apply a rubric the same way for every student and give feedback they can act on."
      actions={
        <>
          <Link href="/dashboard/tutor/assessment" className={secondaryButton}>
            <Grid3x3 className="h-4 w-4" aria-hidden="true" />
            Assessment Grid
          </Link>
          <Link href="/dashboard/tutor/assessments/create" className={primaryButton}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Assessment
          </Link>
        </>
      }
    >
      {rubrics.length === 0 ? (
        <EmptyState filtered={false} clearHref="/dashboard/tutor/resources/assessments" none="No rubrics defined yet." />
      ) : (
        <DataTable caption="Marking rubrics" minWidth={680}>
          <thead>
            <tr>
              <th scope="col" className={TH}>Rubric</th>
              <th scope="col" className={TH}>Course</th>
              <th scope="col" className={TH}>Grade</th>
              <th scope="col" className={TH}>Exercise type</th>
              <th scope="col" className={`${TH} text-right`}>Max score</th>
            </tr>
          </thead>
          <tbody>
            {rubrics.map((r) => (
              <tr key={r.id}>
                <td className={TD}>
                  <span className="font-medium">{r.name}</span>
                  {!r.isActive && <Chip className="ml-2">Inactive</Chip>}
                </td>
                <td className={TD}>{r.course.title}</td>
                <td className={TD}>{r.gradeLevel.label}</td>
                <td className={TD}>{word(r.exerciseType)}</td>
                <td className={`${TD} text-right font-mono`}>{r.maxScore}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </ListPage>
  );
}
