// @featuretrace:tutoring-plan — Planner screen (template E): header, then the plan-a-session workspace.
// Layer: frontend
// Data flow: planner page props → PlanSessionForm → POST /api/academic/sessions/manage (centre-scoped)
// Related: app/dashboard/tutor/planner/page.tsx
//          components/tutoring/PlanSessionForm.tsx
import Link from "next/link";
import { CalendarDays } from "lucide-react";
import PlanSessionForm, { type PlannerStudent } from "@/components/tutoring/PlanSessionForm";
import { PageBody } from "@/components/templates/PageBody";
import { PageHeader } from "@/components/ui/PageHeader";
import { secondaryButton } from "@/components/templates/FormPage";
import type { TutoringSettings } from "@/lib/tutoring/capacity";

interface Props {
  students: PlannerStudent[];
  settings: TutoringSettings;
  timezone: string;
}

export default function SessionPlannerClient({ students, settings, timezone }: Props) {
  return (
    <PageBody width="full" gap="gap-5">
      <PageHeader
        eyebrow="Planner"
        title="Plan a session"
        description="Pick the students, check each plan, then create the session. Every plan can be adjusted afterwards."
        actions={
          <Link href="/dashboard/tutor/sessions?view=calendar" className={secondaryButton}>
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Sessions calendar
          </Link>
        }
      />
      <PlanSessionForm
        students={students}
        defaultGroupSize={settings.defaultGroupSize}
        maxGroupSize={settings.maxGroupSize}
        lessonMinutes={settings.lessonMinutes}
        timezone={timezone}
      />
    </PageBody>
  );
}
