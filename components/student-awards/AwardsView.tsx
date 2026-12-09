// @featuretrace:student-awards — "My awards": subject level cards, mastery points + rules, badge grid, certificates, tutor stars, prize shelf.
// Layer: frontend
// Data flow: AwardsViewData (app/dashboard/student/gamification/page.tsx) → sections; no XP level, no leaderboard, no streak
// Related: design_handoff_aetherlearn/designs/Student Awards.dc.html
//          lib/student-awards.ts
//          components/student-awards/ChoosePrizeButton.tsx
// Tests: tests/api/student-awards.test.ts
import Link from "next/link";
import type { ReactNode } from "react";
import { Award, BookOpen, CalendarCheck, Calculator, Clock, FlaskConical, Footprints, PenLine, RotateCcw, Sparkles, Star, TrendingUp, Users, type LucideIcon } from "lucide-react";
import type { BadgeCategory, TuitionSubject } from "@prisma/client";
import { LevelProgress } from "@/components/ui/LevelProgress";
import { MASTERY_RULES, type BadgeTile, type Certificates, type PrizeState } from "@/lib/student-awards";
import type { SubjectLevel } from "@/lib/student-home";
import type { BadgeRule } from "@/lib/config/gamification";
import ChoosePrizeButton from "./ChoosePrizeButton";

export interface PrizeView {
  id: string;
  name: string;
  cost: number;
  imageUrl: string | null;
  state: PrizeState;
}

export interface AwardsViewData {
  levels: SubjectLevel[];
  /** Existing spendable points (GamificationProfile.totalXP); never shown as a level. */
  points: number;
  badges: BadgeTile[];
  certificates: Certificates;
  /** Tutor stars (TutorStar): reason text and when. */
  stars: { id: string; text: string; when: string }[];
  prizeShop: boolean;
  balance: number;
  prizes: PrizeView[];
  /** R2-6: the 5–8 band sees each badge as a picture with one short line (its name). */
  young?: boolean;
}

const CARD = "rounded-card-student border border-[#E2E8E6] bg-white dark:border-gray-700 dark:bg-gray-800";
const SUBJECT_ICON: Partial<Record<TuitionSubject, LucideIcon>> = { MATHEMATICS: Calculator, SCIENCE: FlaskConical, STEM: FlaskConical, WRITING: PenLine };
const BADGE_ICON: Record<BadgeCategory, LucideIcon> = { COMPLETION: Sparkles, MASTERY: TrendingUp, SOCIAL: Users, SPECIAL: Star, STREAK: Award };
/** One picture per badge in the tutoring set; anything else falls back to its category. */
const RULE_ICON: Record<BadgeRule, LucideIcon> = { lessons_mastered: Footprints, level_finished: TrendingUp, catchup_on_time: Clock, tried_again: RotateCcw, sessions_attended: CalendarCheck };

function Section({ title, icon, aside, children }: { title: string; icon?: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className={`${CARD} flex flex-col gap-3.5 px-[26px] py-6`}>
      <div className="flex items-center gap-2.5">
        {icon}
        <h2 className="flex-1 text-xl font-semibold text-ink dark:text-white">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

const PhotoSlot = ({ url }: { url: string | null }) =>
  url ? (
    // Centre-uploaded prize photo; any host, so a plain img (next/image needs configured domains).
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" className="h-[52px] w-[52px] rounded-xl object-cover" />
  ) : (
    <span className="h-[52px] w-[52px] rounded-xl bg-[repeating-linear-gradient(45deg,#F3F6F5_0_6px,#EAEFED_6px_12px)] dark:bg-gray-700" aria-hidden="true" />
  );

export function PrizeShelf({ prizes, aside }: { prizes: PrizeView[]; aside?: ReactNode }) {
  return (
    <Section title="Prize shelf" aside={aside ?? <span className="text-[13px] text-ink-2 dark:text-gray-300">at the front desk</span>}>
      {prizes.length === 0 ? (
        <p className="text-sm text-ink-2 dark:text-gray-300">No prizes on the shelf right now.</p>
      ) : (
        <ul>
          {prizes.map((p) => (
            <li key={p.id} className="grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3.5 border-t border-[#EEF2F1] py-2.5 dark:border-gray-700">
              <PhotoSlot url={p.imageUrl} />
              <div className="flex min-w-0 flex-col">
                <strong className="text-[15px] font-medium text-ink dark:text-white">{p.name}</strong>
                <span className="text-[13px] text-ink-2 dark:text-gray-300">{p.cost} points</span>
              </div>
              {p.state.kind === "choose" ? (
                <ChoosePrizeButton awardId={p.id} name={p.name} />
              ) : p.state.kind === "pending" ? (
                <span className="inline-flex h-10 items-center rounded-[10px] border border-[#F5DDB8] bg-[#FFF6E8] px-4 text-sm font-medium text-[#9A4A0C] dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-200">
                  Waiting for desk
                </span>
              ) : (
                <span className="inline-flex h-10 items-center rounded-[10px] bg-[#F6F8F7] px-4 text-sm font-medium text-ink-2 dark:bg-gray-700 dark:text-gray-300">
                  Need {p.state.short}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export default function AwardsView({ data }: { data: AwardsViewData }) {
  const { levels, points, badges, certificates, stars, prizeShop, prizes, young = false } = data;
  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <main id="main-content" className="flex flex-col gap-6 px-4 pb-12 pt-8 sm:px-10">
      <header>
        <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[34px] dark:text-white">My awards</h1>
        <p className="mt-1.5 font-read text-[17px] text-ink-2 dark:text-gray-300">You earn points by mastering lessons and reaching goals, not by doing more questions.</p>
      </header>

      <section aria-label="Levels and points" className="grid gap-5 md:grid-cols-2 xl:grid-cols-[repeat(var(--cols),minmax(0,1fr))_minmax(0,0.9fr)]" style={{ ["--cols" as string]: Math.max(1, levels.length) }}>
        {levels.map((l) => {
          const Icon = SUBJECT_ICON[l.subject] ?? BookOpen;
          return (
            <div key={l.placementId} className={`${CARD} flex flex-col gap-3.5 px-6 py-[22px]`}>
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E1F2F1] text-[#0E6E78] dark:bg-teal-900/60 dark:text-teal-100" aria-hidden="true">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="flex flex-1 flex-col">
                  <h2 className="text-[17px] font-semibold text-ink dark:text-white">{l.subjectName}</h2>
                  <span className="text-[13px] text-ink-2 dark:text-gray-300">
                    {l.done} of {l.total} lessons mastered
                  </span>
                </div>
                <span className="text-2xl font-semibold text-ink dark:text-white">{l.yearLabel}</span>
              </div>
              <LevelProgress done={l.done} total={l.total} label={`${l.subjectName}: lessons mastered`} />
              <span className="text-sm text-ink-2 dark:text-gray-300">{l.nextText}</span>
            </div>
          );
        })}
        <div className="flex flex-col gap-2.5 rounded-card-student bg-ink px-6 py-[22px] text-white dark:bg-gray-950">
          <h2 className="text-sm">Mastery points</h2>
          <span className="text-[44px] font-semibold leading-none">{points}</span>
          <ul className="mt-auto flex flex-col gap-1 text-[13px] text-[#E3E6EA]" aria-label="How you earn points">
            {MASTERY_RULES.map((r) => (
              <li key={r.label}>
                +{r.points} · {r.label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className={`${CARD} flex flex-col gap-[18px] px-[26px] py-6`}>
          <div className="flex items-center">
            <h2 className="flex-1 text-xl font-semibold text-ink dark:text-white">Badges</h2>
            <span className="text-sm text-ink-2 dark:text-gray-300">
              {earnedCount} of {badges.length} earned
            </span>
          </div>
          {badges.length === 0 ? (
            <p className="text-sm text-ink-2 dark:text-gray-300">No badges yet.</p>
          ) : (
            <ul className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
              {badges.map((b) => {
                const Icon = b.rule ? RULE_ICON[b.rule] : BADGE_ICON[b.category];
                return (
                  <li
                    key={b.id}
                    data-badge={b.rule ?? b.category}
                    className={`flex items-center gap-3.5 rounded-2xl border p-3.5 ${young ? "flex-col text-center" : ""} ${
                      b.earned ? "border-[#E2E8E6] bg-white dark:border-gray-600 dark:bg-gray-800" : "border-[#EEF2F1] bg-[#F6F8F7] dark:border-gray-700 dark:bg-gray-900"
                    }`}
                  >
                    <span
                      className={`flex ${young ? "h-[80px] w-[80px]" : "h-[54px] w-[54px]"} flex-none items-center justify-center rounded-full ${
                        b.earned ? "bg-[#FFF1C9] text-[#8A5A00]" : "bg-[#EEF2F1] text-ink-3 dark:bg-gray-700 dark:text-gray-400"
                      }`}
                      aria-hidden="true"
                    >
                      <Icon className={young ? "h-10 w-10" : "h-[26px] w-[26px]"} />
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <strong className={`text-sm font-semibold ${b.earned ? "text-ink dark:text-white" : "text-ink-2 dark:text-gray-300"}`}>
                        {b.name}
                        <span className="sr-only">{b.earned ? " (earned)" : " (not yet)"}</span>
                      </strong>
                      {!young && <span className="text-xs leading-snug text-ink-2 dark:text-gray-300">{b.criteria}</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex flex-col gap-3 pt-1.5">
            <h2 className="text-xl font-semibold text-ink dark:text-white">Certificates</h2>
            <ul className="grid gap-3.5 sm:grid-cols-3">
              {certificates.earned.map((c) => (
                <li
                  key={c.id}
                  className="flex h-[120px] flex-col items-center justify-center gap-1 rounded-[14px] border border-[#E2E8E6] bg-[repeating-linear-gradient(45deg,#F3F6F5_0_8px,#EAEFED_8px_16px)] px-3 text-center dark:border-gray-700 dark:bg-gray-700 dark:bg-none"
                >
                  <Award className="h-5 w-5 text-[#8A5A00] dark:text-yellow-300" aria-hidden="true" />
                  <strong className="text-[13px] font-medium text-ink dark:text-white">{c.title}</strong>
                </li>
              ))}
              {certificates.next.map((c) => (
                <li key={c.id} className="flex h-[120px] flex-col items-center justify-center rounded-[14px] border-2 border-dashed border-[#D5DDDA] px-4 text-center text-[13px] text-ink-2 dark:border-gray-600 dark:text-gray-300">
                  <span>{c.title}</span>
                  <span>{c.detail}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="flex flex-col gap-6">
          <Section
              title="Stars from tutors"
              icon={<Star className="h-5 w-5 text-[#B07F00]" aria-hidden="true" />}
              aside={stars.length > 0 ? <span className="text-sm text-ink-2 dark:text-gray-300">{stars.length} so far</span> : undefined}
            >
              {stars.length === 0 ? (
                <p className="text-sm text-ink-2 dark:text-gray-300">No stars yet. Your tutor gives one when you keep trying, use a good strategy, check your work or help the group.</p>
              ) : (
              <ul>
                {stars.map((s) => (
                  <li key={s.id} className="flex flex-col gap-1 border-t border-[#EEF2F1] py-3 dark:border-gray-700">
                    <span className="flex justify-between text-[13px]">
                      <strong className="font-semibold text-[#8A5A00] dark:text-yellow-200">Tutor star</strong>
                      <span className="capitalize text-ink-2 dark:text-gray-300">{s.when}</span>
                    </span>
                    <p className="font-read text-[15px] leading-snug text-ink dark:text-gray-100">{s.text}</p>
                  </li>
                ))}
              </ul>
              )}
            </Section>

          {prizeShop && (
            <PrizeShelf
              prizes={prizes}
              aside={
                <Link href="/dashboard/student/awards" className="inline-flex items-center text-[13px] font-medium text-[#0E6E78] underline-offset-2 hover:underline dark:text-teal-300 [@media(pointer:coarse)]:min-h-11">
                  My prizes
                </Link>
              }
            />
          )}
        </div>
      </div>
    </main>
  );
}
