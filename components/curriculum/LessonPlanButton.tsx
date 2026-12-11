"use client";
// @featuretrace:lesson-plans — "Lesson plan" button: fetches the plan the tutor's centre uses and opens it in a side panel.
// Native <dialog> (showModal): focus moves in and stays inside, Escape closes, focus returns to the button.
// Layer: frontend
// Data flow: planner Library / console "Today's plan" → GET /api/v1/lesson-plans/[lessonId] → LessonPlanView (centre-scoped)
// Related: app/api/v1/lesson-plans/[lessonId]/route.ts
//          components/curriculum/LessonPlanView.tsx
//          components/tutoring/PlanSessionForm.tsx
//          components/tutoring/TutorConsole.tsx
// Tests: tests/api/lesson-plan-view.test.ts
import { useId, useRef, useState } from "react";
import { BookOpen, X } from "lucide-react";
import LessonPlanView from "./LessonPlanView";
import type { LessonPlan } from "@/lib/curriculum/lesson-plan";
import { TERMS } from "@/lib/curriculum/terms";

interface Loaded {
  lessonId: string;
  title: string;
  stepCode: string | null;
  plan: LessonPlan;
  passage: string | null;
}

const BUTTON =
  "inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line-hover bg-white px-3 text-[13px] font-medium text-ink hover:border-ink-3 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-role-tutor/40 dark:border-gray-600 dark:bg-gray-800 dark:text-white [@media(pointer:coarse)]:h-11";

export default function LessonPlanButton({ lessonId, lessonTitle }: { lessonId: string; lessonTitle: string }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);

  const open = async () => {
    dialog.current?.showModal();
    if (loaded) return;
    setError(null);
    try {
      const res = await fetch(`/api/v1/lesson-plans/${lessonId}`);
      if (!res.ok) throw new Error(res.status === 404 ? "This lesson has no plan." : "The plan could not be loaded. Try again.");
      setLoaded((await res.json()) as Loaded);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The plan could not be loaded. Try again.");
    }
  };

  return (
    <>
      <button type="button" className={BUTTON} aria-haspopup="dialog" aria-label={`${TERMS.lessonPlan}: ${lessonTitle}`} onClick={open}>
        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
        Plan
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-xl overflow-y-auto bg-white p-0 text-ink shadow-popover backdrop:bg-black/40 dark:bg-gray-800 dark:text-white"
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      >
        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-ink-3 dark:text-gray-400">{TERMS.lessonPlan}{loaded?.stepCode ? ` · ${loaded.stepCode}` : ""}</p>
              <h2 id={`${id}-title`} className="text-lg font-semibold">{loaded?.title ?? lessonTitle}</h2>
            </div>
            <button type="button" className={BUTTON} onClick={() => dialog.current?.close()}>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Close
            </button>
          </div>
          {loaded ? (
            <>
              <LessonPlanView plan={loaded.plan} passage={loaded.passage} />
              {/* LP-5c: tutors suggest a change; a leader opening it is taken to the editor instead. */}
              <p className="flex flex-wrap gap-4 text-sm font-semibold">
                <a href={`/dashboard/tutor/lessons/${loaded.lessonId}/suggest`} className="underline underline-offset-4">
                  Suggest a change
                </a>
                {/* LP-15: the tutor's own suggestions and what was decided. */}
                <a href="/dashboard/tutor/suggestions" className="underline underline-offset-4">
                  My suggestions
                </a>
              </p>
            </>
          ) : (
            <p role="status" className="text-sm text-ink-2 dark:text-gray-300">{error ?? "Loading the plan…"}</p>
          )}
        </div>
      </dialog>
    </>
  );
}
