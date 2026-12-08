// @featuretrace:tutor-resources — Teaching resources hub (template B): Lesson Templates, Assessment Tools and the Skill Map.
// Layer: frontend
// Data flow: auth() → prisma counts (my session templates, centre rubrics) → two link cards
// Related: app/dashboard/tutor/resources/templates/page.tsx
//          app/dashboard/tutor/resources/assessments/page.tsx
import { redirect } from "next/navigation";
import { ClipboardCheck, FileText, Map as MapIcon } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ListPage } from "@/components/templates";
import { LinkCard } from "@/components/ui/Card";

export default async function TutorResourcesPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER") redirect("/dashboard");

  const [templates, rubrics] = await Promise.all([
    prisma.sessionTemplate.count({ where: { tutorId: user.id } }),
    prisma.assessmentRubric.count({ where: { course: { centerId: user.centerId } } }),
  ]);

  return (
    <ListPage eyebrow="Content" title="Teaching Resources" description="Templates for recurring sessions, and the rubrics and tools you assess with.">
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <li>
          <LinkCard
            href="/dashboard/tutor/resources/templates"
            title="Lesson Templates"
            as="h2"
            icon={<FileText className="h-5 w-5" />}
            badge={`${templates} template${templates === 1 ? "" : "s"}`}
            description="Your recurring session structures: day, time, mode and capacity."
            className="h-full"
          />
        </li>
        <li>
          <LinkCard
            href="/dashboard/tutor/resources/assessments"
            title="Assessment Tools"
            as="h2"
            icon={<ClipboardCheck className="h-5 w-5" />}
            badge={`${rubrics} rubric${rubrics === 1 ? "" : "s"}`}
            description="Your centre's marking rubrics, and recording a subject assessment."
            className="h-full"
          />
        </li>
        <li>
          <LinkCard
            href="/dashboard/tutor/skill-map"
            title="Skill Map"
            as="h2"
            icon={<MapIcon className="h-5 w-5" />}
            badge="English and Maths, F–10"
            description="Every step with its questions and worked solutions, plus Starting Point Checks and Level Tests to print."
            className="h-full"
          />
        </li>
      </ul>
    </ListPage>
  );
}
