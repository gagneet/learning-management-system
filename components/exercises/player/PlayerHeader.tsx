// @featuretrace:exercise-item-check — Lesson player header row: Save & exit, lesson path + item progress, Read aloud, Ask for help.
// Layer: frontend
// Data flow: ExercisePlayer / LessonDetailClient → PlayerHeader → ProgressSegments + ReadAloudButton
// Related: components/exercises/player/parts.tsx
//          components/exercises/player/ReadAloudButton.tsx
// Tests: tests/api/lesson-player.test.ts
import Link from "next/link";
import { ChevronLeft, Hand } from "lucide-react";
import type { SegmentState } from "@/lib/exercise-player";
import { ProgressSegments } from "./parts";
import { ReadAloudButton } from "./ReadAloudButton";

export function PlayerHeader({
  exitHref,
  exitLabel = "Save & exit",
  path,
  segments,
  current = 0,
  readText,
  readLabel,
}: {
  exitHref: string;
  exitLabel?: string;
  path: string;
  /** One per question; omit for no progress bar. */
  segments?: SegmentState[];
  current?: number;
  /** What Read aloud says; omit to hide it. */
  readText?: string;
  /** Read aloud's label, e.g. "Read to me" for ages 5–8. */
  readLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 sm:gap-4">
      <Link
        href={exitHref}
        className="flex h-11 items-center gap-2 rounded-xl border border-[#E2E8E6] bg-white pl-2.5 pr-4 text-[15px] text-ink hover:border-[#D9D4CA] dark:border-gray-600 dark:bg-gray-800 dark:text-white"
      >
        <ChevronLeft aria-hidden className="h-5 w-5" />
        {exitLabel}
      </Link>
      <div className="order-last flex w-full flex-col items-center gap-1.5 md:order-none md:w-auto md:flex-1">
        <span className="text-center text-sm text-ink-2 dark:text-gray-300">{path}</span>
        {segments && segments.length > 0 && <ProgressSegments states={segments} current={current} />}
      </div>
      <div className="ml-auto flex items-center gap-3 md:ml-0">
        {readText && <ReadAloudButton text={readText} label={readLabel} />}
        <Link
          href="/dashboard/student/help"
          className="flex h-11 items-center gap-2 rounded-full border-2 border-[#E5484D] bg-white px-[18px] text-[15px] font-semibold text-[#C2362B] hover:bg-[#FDECEA] dark:bg-gray-800 dark:text-red-300"
        >
          <Hand aria-hidden className="h-[18px] w-[18px]" />
          Ask for help
        </Link>
      </div>
    </div>
  );
}
