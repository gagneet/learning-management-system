// @featuretrace:marketing-site — /docs (template H): a guide to each role's pages, plus the API basics.
// @featuretrace:user-guides — GD-2: each role section links to its full guide at /docs/<role>.
// Layer: frontend
// Data flow: GUIDES (lib/guides.ts) → links (global)
// Related: lib/navigation.ts (the page names used here), docs/user-guides/*, config/nginx/lms (rate limits)
import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/templates";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { Bullets, Callout, DocSection, SubHeading, Terms, proseLink } from "@/components/marketing/Prose";
import { GUIDES } from "@/lib/guides";

export const metadata: Metadata = {
  title: "Documentation | AetherLearn",
  description: "How to use AetherLearn: a guide for tutors, students, parents and centre staff, and the API basics.",
};

const CONTENTS = [
  { id: "start", label: "Getting started" },
  { id: "tutors", label: "For tutors" },
  { id: "students", label: "For students" },
  { id: "parents", label: "For parents" },
  { id: "staff", label: "For centre staff" },
  { id: "accessibility", label: "Accessibility" },
  { id: "api", label: "API" },
];

const code = "rounded bg-subtle px-1.5 py-0.5 font-mono text-[13px] text-ink dark:bg-gray-900 dark:text-gray-100";

export default function DocsPage() {
  return (
    <MarketingShell>
      <DocPage eyebrow="Documentation" title="Using AetherLearn" meta="A short guide to each role's pages. Page names match the menus you see after signing in." contents={CONTENTS}>
        <DocSection id="start" title="Getting started">
          <p>
            <Link href="/login" className={proseLink}>Sign in</Link> with the email address and password your centre set up. You land on the home page for
            your role; the menu on the left (or along the top for parents and younger students) lists everything else you can open. The back button at the
            top of each page takes you one level up.
          </p>
          <p>Full guides, step by step:</p>
          <Bullets
            items={GUIDES.map((g) => (
              <Link key={g.slug} href={`/docs/${g.slug}`} className={proseLink}>{g.title}</Link>
            ))}
          />
          <Callout title="Shared devices at the centre">
            Staff can mark a centre tablet or computer as a shared device (in Settings, or from the sign-in page). Students who leave a shared device idle are
            signed out after 4 minutes, or 12 minutes during a live session.
          </Callout>
        </DocSection>

        <DocSection id="tutors" title="For tutors">
          <Terms
            items={[
              { term: "Home", detail: "What's waiting for you (help requests, marking, students who need attention), what's live or next, and how your students are doing." },
              { term: "Today's Sessions", detail: "Your sessions for today, each student's planned lesson, and what needs doing before and after." },
              { term: "Plan Session", detail: "Choose each student's lesson and exercises before the session." },
              { term: "Tutor console", detail: "Open it from a live session: students grouped by in the room and online, their progress, and who needs help, is stuck or is idle. End the session when you finish; if you forget, it closes itself 15 minutes after its end time." },
              { term: "Help Requests", detail: "Requests students send during a session; acknowledge, respond and resolve them." },
              { term: "Marking Queue", detail: "Homework and written work waiting for marks, including paper work uploaded with printed labels." },
              { term: "Catch-up Packages", detail: "Work for students who missed a session, due within 7 days of the session." },
              { term: "My Students", detail: "Everyone in your courses or booked into your sessions (the same students as on your Home), with each one's levels, assessments and history; promote a student after a promotion test." },
            ]}
          />
          <p><Link href="/docs/tutor" className={proseLink}>Read the full tutor guide</Link></p>
        </DocSection>

        <DocSection id="students" title="For students">
          <Terms
            items={[
              { term: "Home", detail: "Your next session, what to work on now and your progress. It looks different for ages 5–8, 9–13 and 14 and over." },
              { term: "Homework", detail: "Exercises set by your tutor. Check each answer and see feedback straight away." },
              { term: "Request Help", detail: "During a live session, ask your tutor for help without putting your hand up." },
              { term: "My Goals", detail: "Goals you are working towards with your tutor." },
              { term: "My Achievements", detail: "Your levels, mastery points, badges, stars from your tutor and the prize shelf (if your centre uses rewards)." },
            ]}
          />
          <p><Link href="/docs/student" className={proseLink}>Read the full student guide</Link></p>
        </DocSection>

        <DocSection id="parents" title="For parents">
          <Terms
            items={[
              { term: "Home", detail: "How each child is going: levels against their age-expected level, recent sessions and tutor notes, the next session. Switch child at the top." },
              { term: "Sessions", detail: "Your child's upcoming sessions and the past four weeks. Report an absence from an upcoming session here or from the Next session card: the tutor is told and a catch-up package is set." },
              { term: "Payments", detail: "Your family's invoices, what is due and what has been paid." },
              { term: "Permissions", detail: "Whether sessions may be recorded and worksheets photographed. You can change your mind at any time." },
              { term: "Support Tickets", detail: "Ask your centre a question and follow the reply." },
            ]}
          />
          <p><Link href="/docs/parent" className={proseLink}>Read the full parent guide</Link></p>
        </DocSection>

        <DocSection id="staff" title="For centre staff">
          <SubHeading>Centre admins</SubHeading>
          <Bullets
            items={[
              "Users: add and manage staff, students and parents.",
              "Classes and Courses: set up class groups and manage course content.",
              "Settings: group size, lesson length, rewards and privacy options for your centre, and Staff access (whether supervisors can see fees and payments, and whether tutors see only their own students).",
            ]}
          />
          <SubHeading>Supervisors</SubHeading>
          <Bullets
            items={[
              "Today in the centre: every session today with its tutor, room and seats, plus what's outstanding (registers to mark, students without a plan, absences reported). Refreshes every minute.",
              "Centre overview and Assessment Analytics: how classes compare with their expected levels, and who is at risk. Export report downloads the overview for the chosen week, term or year as a CSV.",
              "Help Requests and Support Tickets across the centre.",
              "Audit Log: who changed what, and when.",
              "Revenue, Fees & Invoices and Transactions (read only), when the centre admin turns on Staff access.",
            ]}
          />
          <SubHeading>Finance admins</SubHeading>
          <Bullets
            items={[
              "Fees & Invoices and Transactions: issue invoices, record payments and request refunds.",
              "Approvals: refunds are approved or rejected here before they count.",
            ]}
          />
        </DocSection>

        <DocSection id="accessibility" title="Accessibility">
          <Bullets
            items={[
              "Choose the Light, Gray or Dark theme from your account menu; it is saved to your account.",
              "Every page starts with a Skip to content link and can be used with a keyboard.",
              "Status is always shown in words as well as colour.",
              "Pages are tested against WCAG 2.2 AA with automated checks.",
            ]}
          />
        </DocSection>

        <DocSection id="api" title="API">
          <p>
            The web app uses a JSON API under <code className={code}>/api</code>. Requests are authenticated with the signed-in session cookie, and every
            endpoint checks the caller&apos;s role and centre. There are no public API keys.
          </p>
          <SubHeading>Examples</SubHeading>
          <Bullets
            items={[
              <><code className={code}>POST /api/academic/sessions/manage</code> creates or updates a session (with the group-size check).</>,
              <><code className={code}>PATCH /api/academic/plan-items/:id</code> updates one item of a student&apos;s session plan.</>,
              <><code className={code}>GET /api/v1/exercises/:id</code> returns an exercise without its answer key.</>,
              <><code className={code}>GET /api/sessions/:id</code> returns a live session.</>,
            ]}
          />
          <SubHeading>Rate limits</SubHeading>
          <p>Sign-in is limited to 20 requests a minute and the API to 100 requests a minute.</p>
        </DocSection>
      </DocPage>
    </MarketingShell>
  );
}
