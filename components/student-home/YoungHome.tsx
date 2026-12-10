// @featuretrace:student-home — Ages 5–8 home: "Hi {name}!", three huge step cards, the reading path and My stars. No numbers but the stars.
// Layer: frontend
// Data flow: StudentHomeView (lib/student-home-data.ts) → cards; Start = the plan's current step
// R2-9: "Help is coming" card while a help request is open; a tutor-led step says "With your tutor" and has no Start.
// Related: design_handoff_aetherlearn/designs/Student Home - Young (5-8).dc.html
//          lib/student-home.ts (youngSteps, pathWindow, readingFirst)
//          components/student-home/ReadAloudButton.tsx
// Tests: tests/api/student-home-views.test.ts, tests/api/student-young-band.test.ts
import Link from "next/link";
import type { ComponentType } from "react";
import { Check, Hand, Laptop, Map as MapIcon, PencilLine, Play, Star, User, type LucideIcon } from "lucide-react";
import { LevelProgress } from "@/components/ui/LevelProgress";
import { pathWindow, readingFirst, youngSteps, type YoungLook } from "@/lib/student-home";
import { helpOpenText } from "@/lib/help-requests";
import type { StudentHomeView } from "@/lib/student-home-data";
import type { NewsItem } from "@/lib/student-news";
import NewsCard from "./NewsCard";
import ReadAloudButton from "./ReadAloudButton";

const KIND_ICON: Record<string, LucideIcon> = { COMPUTER: Laptop, WRITTEN: PencilLine, TUTOR_LED: User };

interface Look {
  card: string;
  disc: string;
  DiscIcon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;
  word: string;
  wordCls: string;
  picture: string;
}

function lookFor(look: YoungLook): Look {
  switch (look) {
    case "done":
      return {
        card: "border-[3px] border-[#BFE3CD] bg-[#E3F4EA] dark:border-green-800 dark:bg-green-950/40",
        disc: "bg-[#2E7D4F] text-white", DiscIcon: Check, word: "Done!", wordCls: "text-[#1E5A33] dark:text-green-200",
        picture: "bg-[#D2EBDB] text-[#1E5A33] dark:bg-green-900/40 dark:text-green-200",
      };
    case "now":
      return {
        card: "border-4 border-owl bg-white shadow-[0_8px_0_#F2C08C] dark:bg-gray-800 dark:shadow-[0_8px_0_#7C4A1A]",
        disc: "bg-owl text-[#2A2340]", DiscIcon: Play, word: "Now", wordCls: "text-[#9A4A0C] dark:text-orange-300",
        picture: "bg-[#FFEBD2] text-[#9A4A0C] dark:bg-orange-950/40 dark:text-orange-200",
      };
    case "paper":
      return {
        card: "border-[3px] border-dashed border-[#D9CBAE] bg-white dark:border-gray-600 dark:bg-gray-800",
        disc: "bg-[#EFE6D3] text-[#5A5170] dark:bg-gray-700 dark:text-gray-200", DiscIcon: PencilLine, word: "On paper", wordCls: "text-[#5A5170] dark:text-gray-300",
        picture: "bg-[#F6EFE0] text-[#5A5170] dark:bg-gray-700 dark:text-gray-200",
      };
    case "tutor":
      return {
        card: "border-[3px] border-dashed border-[#D9CBAE] bg-white dark:border-gray-600 dark:bg-gray-800",
        disc: "bg-[#EFE6D3] text-[#5A5170] dark:bg-gray-700 dark:text-gray-200", DiscIcon: User, word: "With your tutor", wordCls: "text-[#5A5170] dark:text-gray-300",
        picture: "bg-[#F6EFE0] text-[#5A5170] dark:bg-gray-700 dark:text-gray-200",
      };
    default:
      return {
        card: "border-[3px] border-[#F3E4C6] bg-white dark:border-gray-600 dark:bg-gray-800",
        disc: "bg-[#EFE6D3] text-[#5A5170] dark:bg-gray-700 dark:text-gray-200", DiscIcon: Laptop, word: "Next", wordCls: "text-[#5A5170] dark:text-gray-300",
        picture: "bg-[#F6EFE0] text-[#5A5170] dark:bg-gray-700 dark:text-gray-200",
      };
  }
}

export default function YoungHome({ view, news = [] }: { view: StudentHomeView; news?: NewsItem[] }) {
  const { firstName, today, rewards, stars, tutorNote, levels, openHelp } = view;
  const cards = today ? youngSteps(today.steps) : [];
  const path = readingFirst(levels);
  const win = path ? pathWindow(path.done, path.total) : null;
  const now = cards.find((c) => c.state === "now");
  const next = cards.find((c) => c.state === "todo");
  const intro = cards.length > 0 ? "Here is your plan for today." : "No lesson today. Have a great day!";
  const spoken = [`Hi ${firstName}!`, openHelp && helpOpenText("tier1"), intro, now && `Now: ${now.title}.`, next && `Then: ${next.title}.`].filter(Boolean).join(" ");

  return (
    <main id="main-content" className="flex flex-col gap-7 px-4 pb-12 pt-9 sm:px-12">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-[40px] font-bold leading-tight tracking-[-0.02em] text-[#2A2340] sm:text-[48px] dark:text-white">Hi {firstName}!</h1>
          <p className="font-read text-2xl text-[#5A5170] dark:text-gray-300">{intro}</p>
        </div>
        <ReadAloudButton text={spoken} />
      </header>

      {/* R2-9: while a help request is open, Home says so (the help button shows the same words). */}
      {openHelp && (
        <Link
          href={`/dashboard/student/help/${openHelp.id}`}
          className="flex items-center gap-5 rounded-card-young border-[3px] border-[#F2C4BF] bg-[#FDECEA] px-8 py-6 text-[#8A2F28] transition-colors duration-150 hover:border-[#E5484D] dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
        >
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#C2362B] text-white" aria-hidden="true">
            <Hand className="h-9 w-9" />
          </span>
          <span className="flex flex-col gap-1">
            <strong className="text-[30px] font-semibold leading-tight">Help is coming</strong>
            <span className="font-read text-2xl">{helpOpenText("tier1")}</span>
          </span>
        </Link>
      )}

      <NewsCard items={news} tier="tier1" />

      {/* Review 3 (M-7): three columns from 1024 px; at 768 px beside the rail each card was about 180 px wide. */}
      {cards.length > 0 && (
        <section aria-label="Today" className="grid gap-6 lg:grid-cols-3">
          {cards.map((c) => {
            const l = lookFor(c.look);
            const Pic = KIND_ICON[c.kind] ?? Laptop;
            const body = (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className={`flex h-14 w-14 items-center justify-center rounded-full ${l.disc}`}>
                    <l.DiscIcon className="h-8 w-8" aria-hidden="true" />
                  </span>
                  <span className={`text-xl font-semibold ${l.wordCls}`}>{l.word}</span>
                </div>
                <div className={`flex h-[150px] items-center justify-center rounded-[22px] ${l.picture}`} aria-hidden="true">
                  <Pic className="h-16 w-16" />
                </div>
                <strong className={`font-read text-[28px] font-semibold leading-snug ${c.look === "paper" || c.look === "tutor" ? "text-[#5A5170] dark:text-gray-300" : "text-[#2A2340] dark:text-white"}`}>{c.title}</strong>
              </>
            );
            const box = `flex flex-col gap-4 rounded-card-young p-6 ${l.card}`;
            return c.look === "now" && today?.continueHref ? (
              <Link key={c.id} href={today.continueHref} data-primary="true" className={`${box} transition-colors duration-150 hover:border-[#D9741A]`}>
                {body}
                <span className="flex h-20 items-center justify-center gap-3 rounded-full bg-owl text-[28px] font-bold text-[#2A2340]">
                  <Play className="h-8 w-8" aria-hidden="true" />
                  Start
                </span>
              </Link>
            ) : (
              <div key={c.id} className={box}>
                {body}
              </div>
            );
          })}
        </section>
      )}

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {path && win && (
          <div className="flex flex-col gap-5 rounded-card-young border-[3px] border-[#F3E4C6] bg-white px-8 py-7 dark:border-gray-700 dark:bg-gray-800">
            <div className="flex items-center gap-3.5">
              <span className="flex h-[52px] w-[52px] items-center justify-center rounded-2xl bg-[#DCEBFF] text-[#1F4E9A]" aria-hidden="true">
                <MapIcon className="h-[30px] w-[30px]" />
              </span>
              <h2 className="flex-1 text-[30px] font-semibold text-[#2A2340] dark:text-white">
                {path.subject === "READING" || path.subject === "ENGLISH" ? "My reading path" : `My ${path.subjectName} path`}
              </h2>
            </div>
            <LevelProgress variant="path" done={win.done} total={win.total} label={`My ${path.subjectName} path`} />
            <p className="font-read text-2xl text-[#2A2340] dark:text-gray-100">
              {path.promotionNext ? "You finished the path! Your tutor has a test for you." : "Every stone is a lesson you finished. Keep going!"}
            </p>
          </div>
        )}

        {rewards ? (
          <Link
            href="/dashboard/student/gamification"
            className="flex flex-col gap-[18px] rounded-card-young border-[3px] border-[#F2DA7A] bg-[#FFF1B8] px-8 py-7 text-[#2A2340] transition-colors duration-150 hover:border-[#E0C04F] dark:border-yellow-700 dark:bg-yellow-950/40 dark:text-white"
          >
            <div className="flex items-center gap-3.5">
              <h2 className="flex-1 text-[30px] font-semibold">My stars</h2>
              <span className="text-[40px] font-bold text-[#7A5A00] dark:text-yellow-200" data-testid="star-count">{stars}</span>
            </div>
            {stars > 0 && (
              <div className="flex flex-wrap gap-2 text-[#B07F00] dark:text-yellow-300" aria-hidden="true">
                {Array.from({ length: Math.min(stars, 10) }, (_, i) => (
                  <Star key={i} className="h-10 w-10 fill-current" />
                ))}
              </div>
            )}
            {tutorNote && <Praise note={tutorNote} />}
          </Link>
        ) : (
          tutorNote && (
            <div className="flex flex-col gap-[18px] rounded-card-young border-[3px] border-[#F2DA7A] bg-[#FFF1B8] px-8 py-7 text-[#2A2340] dark:border-yellow-700 dark:bg-yellow-950/40 dark:text-white">
              <h2 className="text-[30px] font-semibold">From your tutor</h2>
              <Praise note={tutorNote} />
            </div>
          )
        )}
      </section>
    </main>
  );
}

function Praise({ note }: { note: NonNullable<StudentHomeView["tutorNote"]> }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-[20px] bg-white px-[18px] py-4 dark:bg-gray-800">
      <span className="text-base text-[#7A5A00] dark:text-yellow-200">
        From {note.tutorName}, {note.when}
      </span>
      <strong className="font-read line-clamp-3 text-2xl font-semibold">“{note.text}”</strong>
    </div>
  );
}
