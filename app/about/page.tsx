// @featuretrace:marketing-site — /about (template H): what AetherLearn is, what it believes, who uses it, how it is built.
// Layer: frontend
// Related: components/templates/DocPage.tsx, components/marketing/Prose.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/templates";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { Bullets, DocSection, Terms, proseLink } from "@/components/marketing/Prose";

export const metadata: Metadata = {
  title: "About | AetherLearn",
  description: "AetherLearn is a learning platform for tutoring centres that run small groups in person and online.",
};

const CONTENTS = [
  { id: "what", label: "What AetherLearn is" },
  { id: "beliefs", label: "What we believe" },
  { id: "roles", label: "Who uses it" },
  { id: "built", label: "How it is built" },
  { id: "next", label: "Talk to us" },
];

export default function AboutPage() {
  return (
    <MarketingShell>
      <DocPage eyebrow="About" title="About AetherLearn" meta="A learning platform for tutoring centres." contents={CONTENTS}>
        <DocSection id="what" title="What AetherLearn is">
          <p>
            AetherLearn is where a tutoring centre runs its sessions, students, families and fees. It was built for centres that teach small groups, often
            with some students in the room and some online at the same time, and where every student in the group works on their own lesson at their own level.
          </p>
          <p>One installation can serve several centres, with each centre&apos;s data kept apart.</p>
        </DocSection>

        <DocSection id="beliefs" title="What we believe">
          <Terms
            items={[
              { term: "Small groups work best", detail: "Small-group tuition loses most of its benefit above 6–7 students, so the platform warns above 6." },
              { term: "Level, not age", detail: "Students are placed by ability in each subject, and move up when a promotion test shows they are ready." },
              { term: "Reward mastery, not activity", detail: "Points come from mastering lessons and reaching goals. There are no public rankings." },
              { term: "Families should know how it is going", detail: "Parents see levels, attendance and the notes tutors share after each session." },
              { term: "Privacy by default", detail: "Recordings and photos of written work need a parent's consent, and staff only see their own centre." },
            ]}
          />
        </DocSection>

        <DocSection id="roles" title="Who uses it">
          <p>Eight roles, each with its own home page and permissions:</p>
          <Terms
            items={[
              { term: "Super admin", detail: "Runs the platform across all centres." },
              { term: "Centre admin", detail: "Runs one centre: users, classes, courses, settings and approvals." },
              { term: "Supervisor", detail: "Oversees teaching and progress in a centre." },
              { term: "Finance admin", detail: "Invoices, payments and refunds for a centre." },
              { term: "Tutor", detail: "Plans and teaches sessions, marks work and follows up absences." },
              { term: "Assessor", detail: "Marks paper work, homework, lessons and promotion tests against rubrics." },
              { term: "Parent", detail: "Follows their children's progress, sessions and payments." },
              { term: "Student", detail: "Works through their lessons, asks for help and earns rewards for mastery." },
            ]}
          />
        </DocSection>

        <DocSection id="built" title="How it is built">
          <Bullets
            items={[
              "Next.js 16 and React 19, written in TypeScript.",
              "PostgreSQL through Prisma, with every centre-owned record tied to its centre.",
              "Sign-in with NextAuth v5; passwords are hashed with bcrypt.",
              "Role-based permissions checked on the server, and an audit log of privileged changes.",
              "Served behind Nginx and Cloudflare, with automated backups before each deployment.",
            ]}
          />
        </DocSection>

        <DocSection id="next" title="Talk to us">
          <p>
            See <Link href="/features" className={proseLink}>what the platform does</Link>, read{" "}
            <Link href="/privacy" className={proseLink}>how we handle data</Link>, or{" "}
            <Link href="/contact" className={proseLink}>contact us</Link> to book a demo.
          </p>
        </DocSection>
      </DocPage>
    </MarketingShell>
  );
}
