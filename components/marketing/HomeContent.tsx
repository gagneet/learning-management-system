// @featuretrace:marketing-site — Home page body: hero, three role stories, how hybrid sessions work, proof (product facts only), features, CTA.
// Layer: frontend
// Data flow: static copy + lib/marketing/features.ts → this view (pure, no hooks) ← app/page.tsx
// Related: components/marketing/MarketingShell.tsx, lib/tutoring/capacity.ts (EFFECTIVE_GROUP_SIZE), lib/config/gamification.ts
// Tests: tests/api/marketing-pages.test.ts, tests/api/wf13-polish.test.ts (seats = default group size), tests/home.spec.ts
// Copy rule: only what the product does today. No customers, testimonials, statistics or prices.
import Link from "next/link";
import type { ReactNode } from "react";
import {
  Accessibility, ArrowRight, Armchair, ClipboardCheck, FileClock, GraduationCap, HandHelping, Laptop, ListChecks, LockKeyhole, Presentation, ShieldCheck, Users,
  type LucideIcon,
} from "lucide-react";
import { LinkCard } from "@/components/ui/Card";
import { NeedChip } from "@/components/ui/NeedChip";
import { ROLE_TINTS } from "@/lib/design/tokens";
import { FEATURES } from "@/lib/marketing/features";
import { EFFECTIVE_GROUP_SIZE } from "@/lib/tutoring/capacity";
import { Column, Eyebrow, MarketingMain, pillPrimary, pillSecondary, textLink } from "./MarketingShell";
import { FeatureIcon } from "./FeatureIcon";
import { DemoBand } from "./DemoBand";

interface Story {
  id: string;
  title: string;
  lead: string;
  points: string[];
  link: { href: string; label: string };
  icon: LucideIcon;
  bar: string;
}

const STORIES: Story[] = [
  {
    id: "story-centres",
    title: "For tutors and centres",
    lead: "Know what every student is doing, in the room and online.",
    points: [
      "My Day lists today's sessions and what each student will work on.",
      "The live console shows who needs help, who is stuck and who is idle, in words as well as colour.",
      "Paper and online work arrives in one marking queue; absences become catch-up packages.",
      "Invoices, refunds with approval, and an audit log of every change.",
    ],
    link: { href: "/features/live-sessions", label: "How live sessions work" },
    icon: Presentation,
    bar: ROLE_TINTS.TEACHER.bar,
  },
  {
    id: "story-families",
    title: "For families",
    lead: "See how your child is going, not just whether they turned up.",
    points: [
      "Your child's level in each subject, compared with where they are expected to be.",
      "The next session, attendance this term, and the notes your child's tutor shares after each session.",
      "Invoices and payments for your family in one place.",
      "You decide whether sessions are recorded and whether worksheets are photographed.",
    ],
    link: { href: "/features/academic-intelligence", label: "How levels work" },
    icon: Users,
    bar: ROLE_TINTS.PARENT.bar,
  },
  {
    id: "story-students",
    title: "For students",
    lead: "Your own lesson, at your own level, with help a tap away.",
    points: [
      "Lessons at your level in each subject, whatever your year group.",
      "Ask your tutor for help with one button during a session.",
      "Points for mastering lessons and reaching goals, not for doing more questions.",
      "Screens made for your age: 5–8, 9–13 and 14 and over.",
    ],
    link: { href: "/features/gamification", label: "How rewards work" },
    icon: GraduationCap,
    bar: ROLE_TINTS.STUDENT.bar,
  },
];

const STEPS: { title: string; body: string; icon: LucideIcon }[] = [
  { title: "Plan", body: "Before the session the tutor sees each student's level and plans their own lesson and exercises.", icon: ListChecks },
  { title: "Teach both rooms", body: "Students at the centre and students joining by video are in the same session, with the same tutor.", icon: Presentation },
  { title: "Help who needs it", body: "Students ask for help from their screen. The tutor sees each request and each student's state as it changes.", icon: HandHelping },
  { title: "Follow up", body: "Attendance is recorded, absences get a catch-up package due within 7 days, and written work goes to marking.", icon: ClipboardCheck },
];

const PROOF: { title: string; body: string; icon: LucideIcon }[] = [
  {
    title: "Accessible",
    body: "Pages are tested against WCAG 2.2 AA with automated axe checks in the light, gray and dark themes.",
    icon: Accessibility,
  },
  {
    title: "Every change recorded",
    body: "Creates, updates, deletions and approvals go into an audit log with who, when and what changed.",
    icon: FileClock,
  },
  {
    title: "Each centre kept apart",
    body: "Staff only ever see their own centre's students, sessions and fees. The centre comes from their sign-in, never from the browser.",
    icon: LockKeyhole,
  },
  {
    title: "Parents decide",
    body: "Sessions are recorded and worksheets photographed only with a parent's consent, asked again whenever the wording changes.",
    icon: ShieldCheck,
  },
];

/**
 * Illustration of one hybrid group: seats in the room and online, each on their own work. Not live data.
 * WF-13: as many seats as the group size a new centre starts with (DEFAULT_TUTORING_SETTINGS.defaultGroupSize, 5).
 */
const SEATS: { where: "room" | "online"; subject: string; help?: boolean }[] = [
  { where: "room", subject: "Reading" },
  { where: "room", subject: "Maths", help: true },
  { where: "room", subject: "Writing" },
  { where: "online", subject: "Maths" },
  { where: "online", subject: "Spelling" },
];

function SeatGroup({ where, label, icon: Icon }: { where: "room" | "online"; label: string; icon: LucideIcon }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink dark:text-white">
        <Icon className="h-4 w-4" aria-hidden="true" />
        {label}
      </p>
      <ul className="flex flex-col gap-2">
        {SEATS.filter((s) => s.where === where).map((s, i) => (
          <li key={`${where}-${i}`} className="flex min-h-11 items-center justify-between gap-2 rounded-[10px] border border-line bg-paper px-3 text-[13px] text-ink-2 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-300">
            <span>Own lesson · {s.subject}</span>
            {s.help && <NeedChip state="help" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

function HybridIllustration() {
  return (
    <figure className="flex flex-col gap-3">
      <div className="rounded-card border border-line bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-line-soft pb-3 dark:border-gray-700">
          <p className="text-[15px] font-semibold text-ink dark:text-white">Hybrid session</p>
          <p className="font-mono text-xs text-ink-2 dark:text-gray-300">1 tutor · {SEATS.length} students</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <SeatGroup where="room" label="In the room" icon={Armchair} />
          <SeatGroup where="online" label="Online" icon={Laptop} />
        </div>
      </div>
      <figcaption className="text-[13px] text-ink-2 dark:text-gray-300">Illustration: one tutor, {SEATS.length} students, each on their own lesson.</figcaption>
    </figure>
  );
}

function SectionHeading({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex max-w-[720px] flex-col gap-3">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 id={id} className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[32px] dark:text-white">
        {title}
      </h2>
      {children && <p className="text-base leading-relaxed text-ink-2 dark:text-gray-300">{children}</p>}
    </div>
  );
}

export function HomeContent() {
  return (
    <MarketingMain>
      {/* Hero */}
      <Column className="grid items-center gap-12 pb-16 pt-12 sm:pt-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <Eyebrow>Intelligent multi-centre learning platform</Eyebrow>
          <h1 className="text-[38px] font-semibold leading-[1.1] tracking-[-0.025em] text-ink sm:text-[52px] dark:text-white">
            Small-group tutoring, in the room and online at once
          </h1>
          <p className="max-w-[54ch] text-lg leading-relaxed text-ink-2 dark:text-gray-300">
            AetherLearn runs a tutoring centre&apos;s sessions, students, families and fees in one place. One tutor teaches a hybrid group, each student
            works at their own level, and families can see how it is going.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/login" prefetch={false} className={pillPrimary}>
              Get Started Free
            </Link>
            <Link href="/features" prefetch={false} className={pillSecondary}>
              Explore Features
            </Link>
          </div>
        </div>
        <HybridIllustration />
      </Column>

      {/* Role stories */}
      <section aria-labelledby="stories-title" className="border-y border-line bg-white py-16 dark:border-gray-700 dark:bg-gray-800/40">
        <Column className="flex flex-col gap-10">
          <SectionHeading id="stories-title" eyebrow="Who it is for" title="One platform, three points of view" />
          <div className="grid gap-5 lg:grid-cols-3">
            {STORIES.map((s) => (
              <article key={s.id} aria-labelledby={s.id} className="flex flex-col gap-4 overflow-hidden rounded-card border border-line bg-paper p-6 dark:border-gray-700 dark:bg-gray-800">
                <span className="-mx-6 -mt-6 mb-1 h-1.5" style={{ background: s.bar }} aria-hidden="true" />
                <s.icon className="h-6 w-6 text-ink dark:text-white" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <h3 id={s.id} className="text-xl font-semibold text-ink dark:text-white">
                    {s.title}
                  </h3>
                  <p className="text-[15px] text-ink-2 dark:text-gray-300">{s.lead}</p>
                </div>
                <ul className="flex flex-1 list-disc flex-col gap-2 pl-5 text-[15px] leading-relaxed text-ink dark:text-gray-100">
                  {s.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <Link href={s.link.href} className={`inline-flex min-h-11 items-center gap-1.5 text-[15px] ${textLink}`}>
                  {s.link.label}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </Column>
      </section>

      {/* How hybrid sessions work */}
      <section aria-labelledby="hybrid-title" className="py-16">
        <Column className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-8">
            <SectionHeading id="hybrid-title" eyebrow="Hybrid sessions" title="How hybrid sessions work">
              A session can be in person, online or both. In a hybrid session the tutor teaches the students in the room and the students on video
              together, and nobody waits for the rest of the group.
            </SectionHeading>
            <ol className="grid gap-4 sm:grid-cols-2">
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex gap-3 rounded-card border border-line bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-subtle font-mono text-xs font-semibold text-ink dark:bg-gray-700 dark:text-white">
                    {i + 1}
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="flex items-center gap-1.5 text-base font-semibold text-ink dark:text-white">
                      <step.icon className="h-4 w-4" aria-hidden="true" />
                      {step.title}
                    </h3>
                    <p className="text-[14px] leading-relaxed text-ink-2 dark:text-gray-300">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <aside aria-labelledby="group-size-title" className="flex flex-col gap-4 self-start rounded-card border border-line bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
            <Users className="h-6 w-6 text-ink dark:text-white" aria-hidden="true" />
            <h3 id="group-size-title" className="text-xl font-semibold text-ink dark:text-white">
              Ideal group: {EFFECTIVE_GROUP_SIZE} or fewer per tutor
            </h3>
            <p className="text-[15px] leading-relaxed text-ink-2 dark:text-gray-300">
              Research on small-group tuition shows most of the benefit is lost above 6–7 students. Each centre sets its usual group size, and AetherLearn
              warns whoever plans a session that goes above {EFFECTIVE_GROUP_SIZE}.
            </p>
          </aside>
        </Column>
      </section>

      {/* Proof: product facts only */}
      <section aria-labelledby="proof-title" className="border-t border-line bg-white py-16 dark:border-gray-700 dark:bg-gray-800/40">
        <Column className="flex flex-col gap-10">
          <SectionHeading id="proof-title" eyebrow="Proof" title="Built to be trusted">
            No borrowed logos or made-up numbers: these are things the product does, and you can check each one in a demo.
          </SectionHeading>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PROOF.map((p) => (
              <li key={p.title} className="flex flex-col gap-2 rounded-card border border-line bg-paper p-5 dark:border-gray-700 dark:bg-gray-800">
                <p.icon className="h-5 w-5 text-ink dark:text-white" aria-hidden="true" />
                <h3 className="text-base font-semibold text-ink dark:text-white">{p.title}</h3>
                <p className="text-[14px] leading-relaxed text-ink-2 dark:text-gray-300">{p.body}</p>
              </li>
            ))}
          </ul>
        </Column>
      </section>

      {/* Features */}
      <section aria-labelledby="features-title" className="py-16">
        <Column className="flex flex-col gap-10">
          <SectionHeading id="features-title" eyebrow="Features" title="Explore the platform" />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <li key={f.slug} className="flex">
                <LinkCard className="w-full" href={`/features/${f.slug}`} title={f.title} description={f.summary} icon={<FeatureIcon name={f.icon} />} />
              </li>
            ))}
            <li className="flex items-center">
              <Link href="/features" className={`inline-flex min-h-11 items-center gap-1.5 px-1 text-[15px] ${textLink}`}>
                See all features
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </Column>
      </section>

      <DemoBand />
    </MarketingMain>
  );
}
