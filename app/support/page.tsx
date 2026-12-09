// @featuretrace:marketing-site — /support (template H): where to get help, and answers to common questions (product facts only).
// Layer: frontend
// Related: app/contact/page.tsx, app/docs/page.tsx, lib/config/gamification.ts, lib/catchups.ts
// Tests: tests/navigation-wayfinding.spec.ts (public header and footer, no breadcrumbs)
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { DocPage } from "@/components/templates";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { DocSection, SubHeading, proseLink } from "@/components/marketing/Prose";

export const metadata: Metadata = {
  title: "Help & Support | AetherLearn",
  description: "Get help with AetherLearn: where to ask, and answers to common questions.",
};

const FAQ: { q: string; a: ReactNode }[] = [
  {
    q: "How do I sign in?",
    a: <>Go to <Link href="/login" className={proseLink}>Sign in</Link> and use the email address and password your centre set up for you. You land on the home page for your role.</>,
  },
  {
    q: "I have forgotten my password.",
    a: "Accounts are managed by your centre, so ask your centre to help you get back in.",
  },
  {
    q: "How does a student ask for help during a session?",
    a: "While a session is live, the student chooses Request Help. The tutor sees the request straight away in Help Requests and in the tutor console, with the student's lesson beside it.",
  },
  {
    q: "What happens when a student misses a session?",
    a: "When an absence is recorded, a catch-up package for the missed work is created for the student, due within 7 days. Tutors track them under Catch-up Packages.",
  },
  {
    q: "How do rewards work?",
    a: "Students earn mastery points: 50 for a lesson or homework set mastered, 150 for a goal reached, 200 for a promotion test passed and 50 for a star from their tutor. Badges mark milestones (first lesson mastered, a level finished, a catch-up done on time, a lesson mastered after another go, 10 sessions) and never compare children. Doing more questions or working faster earns nothing extra, and there are no public rankings. A centre can switch rewards off.",
  },
  {
    q: "What can parents see?",
    a: "Each child's level in each subject against their age-expected level, recent sessions with the notes tutors share, the next session, attendance this term, and the family's invoices and payments. Parents choose under Permissions whether sessions may be recorded and worksheets photographed.",
  },
  {
    q: "Who can see a student's information?",
    a: "Staff at the student's own centre, according to their role, and the student's parents. Staff at other centres cannot. Privileged changes are recorded in the audit log.",
  },
  {
    q: "Which roles are there?",
    a: "Super admin, centre admin, supervisor, finance admin, tutor, assessor, parent and student.",
  },
  {
    q: "Can I change how it looks?",
    a: "Yes. Choose the Light, Gray or Dark theme from your account menu or in Settings. Your choice is saved to your account.",
  },
];

export default function SupportPage() {
  return (
    <MarketingShell>
      <DocPage
        eyebrow="Help"
        title="Help & Support"
        meta="Where to ask, and answers to the questions we hear most."
        contents={[
          { id: "ask", label: "Where to ask" },
          { id: "faq", label: "Common questions" },
        ]}
      >
        <DocSection id="ask" title="Where to ask">
          <p>
            <strong>Signed in?</strong> Parents, tutors and centre staff can raise a ticket from Support Tickets; your centre replies there. Students
            should ask their tutor.
          </p>
          <p>
            <strong>Not signed in, or something else?</strong> <Link href="/contact" className={proseLink}>Contact us</Link> by email, or read the{" "}
            <Link href="/docs" className={proseLink}>documentation</Link> for a guide to each role.
          </p>
        </DocSection>

        <DocSection id="faq" title="Common questions">
          {FAQ.map((f) => (
            <div key={f.q} className="flex flex-col gap-1">
              <SubHeading>{f.q}</SubHeading>
              <p className="text-ink-2 dark:text-gray-300">{f.a}</p>
            </div>
          ))}
        </DocSection>
      </DocPage>
    </MarketingShell>
  );
}
