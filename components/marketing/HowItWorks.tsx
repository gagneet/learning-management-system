"use client";
// @featuretrace:marketing-site — "How a session works" stepper on the home page (WEB-4): four steps, each told for the child and for the parent.
// Layer: frontend
// Data flow: SESSION_STEPS (static, product facts from docs/user-guides/roles/{student,parent}.md) → buttons + one panel (global)
// Related: components/marketing/HomeContent.tsx
// Tests: tests/api/marketing-pages.test.ts
import { useState } from "react";

export const SESSION_STEPS = [
  {
    title: "Plan",
    child: "Your tutor gets your own lesson ready, at your level in each subject.",
    parent: "Before the session the tutor sees your child's Year level in each subject and plans their lesson and practice from it.",
  },
  {
    title: "Learn",
    child: "Work with your tutor, practise on the computer, then try some written work.",
    parent: "In the room or joining online, with the same tutor. Each child in the small group works on their own lesson.",
  },
  {
    title: "Get help",
    child: "Stuck? Tap I need help and your tutor comes to you. A wrong try gets you a hint.",
    parent: "The tutor's screen shows who has asked for help, who is stuck and who has gone quiet, so nobody waits unnoticed.",
  },
  {
    title: "Report home",
    child: "Master a lesson to earn mastery points and badges. Next time you move on.",
    parent: "You see what your child worked on and the tutor's note, then a session report. A missed session gets catch-up work.",
  },
] as const;

export function HowItWorks() {
  const [current, setCurrent] = useState(0);
  return (
    <div className="flex flex-col gap-6">
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Steps">
        {SESSION_STEPS.map((s, i) => (
          <li key={s.title}>
            <button
              type="button"
              aria-pressed={i === current}
              aria-controls="how-panel"
              onClick={() => setCurrent(i)}
              className="flex min-h-14 w-full items-center gap-3 rounded-full border border-line bg-white px-4 text-left text-[15px] font-semibold text-ink transition-colors aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:aria-pressed:border-white dark:aria-pressed:bg-white dark:aria-pressed:text-ink"
            >
              <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FDE3C2] text-ink">
                {i + 1}
              </span>
              {s.title}
            </button>
          </li>
        ))}
      </ol>
      <div id="how-panel" aria-live="polite" className="grid gap-4 md:grid-cols-2">
        {SESSION_STEPS.map((s, i) => (
          <div key={s.title} hidden={i !== current} className={i === current ? "contents" : "hidden"}>
            <p className="rounded-card border-l-4 border-role-student bg-white p-5 font-read text-lg leading-relaxed text-ink dark:bg-gray-800 dark:text-gray-100">
              <span className="block text-sm font-semibold text-role-student dark:text-teal-300">For your child</span>
              {s.child}
            </p>
            <p className="rounded-card border-l-4 border-role-parent bg-white p-5 text-[15px] leading-relaxed text-ink dark:bg-gray-800 dark:text-gray-100">
              <span className="block text-sm font-semibold text-role-parent dark:text-violet-300">For you</span>
              {s.parent}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
