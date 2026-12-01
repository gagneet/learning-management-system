"use client";
// @featuretrace:tutoring-plan — Planner screen: calendar of the tutor's sessions and the plan-a-session form.
// Layer: frontend
// Data flow: planner page props → CalendarView / PlanSessionForm → POST /api/academic/sessions/manage (centre-scoped)
// Related: app/dashboard/tutor/planner/page.tsx
//          components/tutoring/PlanSessionForm.tsx
import { useState } from "react";
import { useRouter } from "next/navigation";
import CalendarView from "@/components/dashboard/tutor/planner/CalendarView";
import PlanSessionForm, { type PlannerStudent } from "@/components/tutoring/PlanSessionForm";
import Header from "@/components/Header";
import type { SessionStatus } from "@prisma/client";
import type { TutoringSettings } from "@/lib/tutoring/capacity";

interface Props {
  user: { name: string; email: string; role: string };
  initialDate: string;
  sessions: { id: string; title: string; status: SessionStatus; startTime: Date; duration: number; studentCount: number }[];
  students: PlannerStudent[];
  settings: TutoringSettings;
  timezone: string;
}

export default function SessionPlannerClient({ user, initialDate, sessions, students, settings, timezone }: Props) {
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState(() => new Date(initialDate));
  const [planning, setPlanning] = useState(false);

  const onDateChange = (date: Date): void => {
    setCurrentDate(date);
    if (date.getFullYear() !== currentDate.getFullYear() || date.getMonth() !== currentDate.getMonth()) {
      router.push(`/dashboard/tutor/planner?month=${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header user={user} breadcrumbs={[{ label: "Sessions", href: "/dashboard/tutor/sessions" }, { label: "Planner" }]} />
      <main id="main-content" className="container mx-auto space-y-6 px-4 py-8">
        {planning ? (
          <>
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Plan a session</h1>
              <button type="button" onClick={() => setPlanning(false)} className="text-sm text-blue-600 hover:underline dark:text-blue-400">
                Back to calendar
              </button>
            </div>
            <PlanSessionForm
              students={students}
              defaultGroupSize={settings.defaultGroupSize}
              maxGroupSize={settings.maxGroupSize}
              lessonMinutes={settings.lessonMinutes}
              timezone={timezone}
            />
          </>
        ) : (
          <CalendarView
            sessions={sessions.map((s) => ({ ...s, courseTitle: `${s.studentCount} student${s.studentCount === 1 ? "" : "s"}` }))}
            currentDate={currentDate}
            onDateChange={onDateChange}
            onCreateSession={() => setPlanning(true)}
          />
        )}
      </main>
    </div>
  );
}
