// @featuretrace:marketing-site — Home page body (WEB-4): hero for parents and children with Pip, For parents, For children, how a session works, for centres, FAQ, demo band.
// Layer: frontend
// Data flow: static copy (facts from docs/user-guides/roles/{parent,student}.md) + lib/marketing/features.ts → this view ← app/page.tsx (global)
// Related: components/marketing/{Pip,HowItWorks,TryAQuestion,ExplainerVideos,DemoBand,MarketingShell}.tsx, lib/tutoring/capacity.ts (EFFECTIVE_GROUP_SIZE)
// Tests: tests/api/marketing-pages.test.ts, tests/api/wf13-polish.test.ts, tests/home.spec.ts
// Copy rule: only what the product does today. No customers, testimonials, statistics or prices. Screenshots are real captures of the seeded demo.
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { LinkCard } from "@/components/ui/Card";
import { FEATURES } from "@/lib/marketing/features";
import { EFFECTIVE_GROUP_SIZE } from "@/lib/tutoring/capacity";
import { TERMS } from "@/lib/curriculum/terms";
import { Column, MarketingMain, pillPrimary, pillSecondary, textLink } from "./MarketingShell";
import { FeatureIcon } from "./FeatureIcon";
import { DemoBand } from "./DemoBand";
import { DashboardOr } from "./DashboardOr";
import { Pip } from "./Pip";
import { HowItWorks } from "./HowItWorks";
import { TryAQuestion } from "./TryAQuestion";
import { ExplainerVideos, explainerVideos } from "./ExplainerVideos";
import { SAMPLE_QUESTIONS } from "@/lib/marketing/sample-questions";

const DEMO = "/contact#book";

const PARENT_POINTS: { title: string; body: string }[] = [
  { title: "What happened in each session", body: "What your child worked on, whether they attended, and the note the tutor shares with you." },
  { title: "A report after the session", body: "How much was done, the score where there is one, and what happens next time. You get a notification when it is ready." },
  { title: "Their Year level, in plain words", body: "Each subject shows your child's Year level next to the expected one, marked Ahead, On track or Extra support." },
  { title: "You decide", body: "Tell the centre when your child will be away or late, and choose whether sessions are recorded or worksheets photographed." },
];

const CHILD_POINTS: { title: string; body: string }[] = [
  { title: "Your own lesson", body: "Lessons at your level in each subject, even if your friends are on different ones." },
  { title: "Help is one tap away", body: "Press Help and your tutor comes to you. You don't have to put your hand up." },
  { title: "Hints, not red crosses", body: "A wrong answer gets a hint or an idea to try. After a few tries you see how it works." },
  { title: "Badges for mastering things", body: "Earn mastery points and badges for getting good at a lesson, not for rushing. No rankings." },
];

const FAQ: { q: string; a: ReactNode }[] = [
  {
    q: "Is AetherLearn a tutoring centre?",
    a: "Yes. AetherLearn runs its own small-group tutoring centres. Our tutors use the AetherLearn software to plan and run each session and to keep you up to date.",
  },
  {
    q: "Which subjects and year levels?",
    a: `English and Mathematics from Foundation to Year 10. Lessons are steps on a ${TERMS.map} aligned to the Australian Curriculum (version 9.0).`,
  },
  {
    q: "How big are the groups?",
    a: `Small. Our centres keep groups small, and the software warns whoever plans a session when a group goes above ${EFFECTIVE_GROUP_SIZE} students.`,
  },
  {
    q: "Can my child join online?",
    a: "Yes, if your centre runs online or hybrid sessions. In a hybrid session some children are in the room and some join by video, with the same tutor.",
  },
  {
    q: "How does my child start?",
    a: `A short ${TERMS.startingPoint} shows where to begin in each subject. Your child then works at that level, whatever their school year.`,
  },
  {
    q: "Who can see my child's information?",
    a: "You, and staff at your child's own centre, according to their role. Staff at our other centres cannot. Privileged changes are recorded in an audit log.",
  },
  {
    q: "What does it cost?",
    a: "Fees depend on the centre and the sessions you choose. Book a demo and we will send you the fees for your centre.",
  },
];

function Section({ id, title, lead, className = "", children }: { id: string; title: string; lead?: string; className?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={`py-16 sm:py-20 ${className}`}>
      <Column className="flex flex-col gap-10">
        <div className="flex max-w-[680px] flex-col gap-3">
          <h2 id={id} className="scroll-mt-24 text-[30px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[38px] dark:text-white">
            {title}
          </h2>
          {lead && <p className="text-lg leading-relaxed text-ink-2 dark:text-gray-300">{lead}</p>}
        </div>
        {children}
      </Column>
    </section>
  );
}

function Points({ items, tint }: { items: { title: string; body: string }[]; tint: "parent" | "student" }) {
  const mark = tint === "parent" ? "bg-role-parent" : "bg-role-student";
  return (
    <ul className="flex flex-col gap-5">
      {items.map((p) => (
        <li key={p.title} className="flex gap-4">
          <span aria-hidden="true" className={`mt-2 h-3 w-3 shrink-0 rotate-45 rounded-[2px] ${mark}`} />
          <div className="flex flex-col gap-1">
            <h3 className="text-lg font-semibold text-ink dark:text-white">{p.title}</h3>
            <p className={`leading-relaxed text-ink-2 dark:text-gray-300 ${tint === "student" ? "font-read text-base" : "text-[15px]"}`}>{p.body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Screenshot({ src, alt, caption, width, height }: { src: string; alt: string; caption: string; width: number; height: number }) {
  return (
    <figure className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-card border border-line bg-white shadow-[0_18px_40px_-24px_rgba(28,36,48,0.35)] dark:border-gray-700">
        <Image src={src} alt={alt} width={width} height={height} sizes="(min-width: 1024px) 560px, 100vw" className="h-auto w-full" />
      </div>
      <figcaption className="text-[13px] text-ink-2 dark:text-gray-300">{caption}</figcaption>
    </figure>
  );
}

export function HomeContent() {
  const videos = explainerVideos();
  return (
    <MarketingMain>
      {/* Hero: Pip on its string, the one moving thing on the page. */}
      <div className="overflow-hidden bg-[#E1F2F1] dark:bg-gray-800/60">
        <Column className="grid items-center gap-10 pb-16 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-6">
            <h1 className="max-w-[16ch] text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[58px] dark:text-white">
              Tutoring that your child looks forward to
            </h1>
            <p className="max-w-[52ch] text-lg leading-relaxed text-ink-2 dark:text-gray-300">
              AetherLearn is how our tutoring centres run small-group English and Maths, Foundation to Year 10. Each child works on their own lesson at their
              own level, the tutor sees straight away when someone is stuck, and you can see how it is going.
            </p>
            <div className="flex flex-wrap gap-3">
              <DashboardOr className={pillPrimary}>
                <Link href={DEMO} className={pillPrimary}>
                  Book a demo
                </Link>
              </DashboardOr>
              <Link href="#try" className={pillSecondary}>
                Try a question
              </Link>
            </div>
            <p className="text-[15px] text-ink-2 dark:text-gray-300">
              Run a tutoring centre of your own?{" "}
              <Link href="/for-centres" className={textLink}>
                Our software is available to other centres
              </Link>
            </p>
          </div>
          <Pip flutter string className="mx-auto h-[220px] w-auto sm:h-[340px]" />
        </Column>
      </div>

      <Section
        id="parents-title"
        title="For parents: know how it is going, not just that they went"
        lead="Sign in on your phone or computer to see every session, report and level, for each of your children."
      >
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <Points items={PARENT_POINTS} tint="parent" />
          <Screenshot
            src="/marketing/parent-session.jpg"
            alt="A parent's session page: two children who attended, the three parts of the lesson each worked on, all done, and the tutor's note."
            caption="A parent's session page, from the demo centre."
            width={1120}
            height={881}
          />
        </div>
      </Section>

      <Section
        id="children-title"
        title="For kids: your own lesson, and help when you need it"
        lead="Big buttons, friendly words, and screens made for your age."
        className="bg-[#FFF6E5] dark:bg-gray-800/40"
      >
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <Screenshot
            src="/marketing/student-help.jpg"
            alt="The Request Help screen for younger students: pictures for I'm stuck, I can't read it, Computer problem and I've finished, and a big red I need help button."
            caption="Asking for help, on the screens for ages 5 to 8."
            width={1120}
            height={700}
          />
          <div className="flex flex-col gap-6">
            <Points items={CHILD_POINTS} tint="student" />
            <Pip className="h-28 w-auto self-end" />
          </div>
        </div>
      </Section>

      <Section id="how" title="How a session works" lead="Choose a step to see it from your child's side and from yours.">
        <HowItWorks />
      </Section>

      {videos.length > 0 && (
        <Section id="watch-title" title="Watch how it works" lead="Two short films: one for children, one for parents. Captions are on.">
          <ExplainerVideos videos={videos} />
        </Section>
      )}

      <Section
        id="try"
        title="Try a question"
        lead="A real Quick Check question from each school year. Pick your child's year, or have a go yourself."
        className="bg-[#E1F2F1] dark:bg-gray-800/60"
      >
        <TryAQuestion questions={SAMPLE_QUESTIONS} />
      </Section>

      <Section
        id="centres-title"
        title="For other tutoring centres"
        lead="The software our centres run on is available to other tutoring centres by arrangement: plan each student's lesson, run hybrid groups, mark paper and online work in one queue, follow up absences, and send families reports and invoices."
        className="border-t border-line bg-white dark:border-gray-700 dark:bg-gray-800/40"
      >
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <li key={f.slug} className="flex">
              <LinkCard className="w-full" href={`/features/${f.slug}`} title={f.title} description={f.summary} icon={<FeatureIcon name={f.icon} />} />
            </li>
          ))}
          <li className="flex flex-col justify-center gap-1">
            <Link href="/features" className={`inline-flex min-h-11 items-center gap-1.5 px-1 text-[15px] ${textLink}`}>
              See all features
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/for-centres" className={`inline-flex min-h-11 items-center gap-1.5 px-1 text-[15px] ${textLink}`}>
              Use it at your centre
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </li>
        </ul>
      </Section>

      <Section id="faq-title" title="Questions parents ask">
        <div className="flex max-w-[760px] flex-col divide-y divide-line border-y border-line dark:divide-gray-700 dark:border-gray-700">
          {FAQ.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-medium text-ink dark:text-white [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden="true" className="text-2xl leading-none text-ink-2 transition-transform group-open:rotate-45 dark:text-gray-300">
                  +
                </span>
              </summary>
              <p className="pb-5 text-[15px] leading-relaxed text-ink-2 dark:text-gray-300">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      <DemoBand
        title="See it for your child or your centre"
        lead="Tell us about your child, or about your own centre, and we will show you the parts that matter to you."
      />
    </MarketingMain>
  );
}
