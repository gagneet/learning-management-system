// @featuretrace:marketing-site — /about (template H): what AetherLearn is, what it believes, who uses it, how it is built.
// Layer: frontend
// Related: components/templates/DocPage.tsx, components/marketing/Prose.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { TERMS } from "@/lib/curriculum/terms";
import { DocPage } from "@/components/templates";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { Bullets, DocSection, Terms, proseLink } from "@/components/marketing/Prose";

export const metadata: Metadata = {
  title: "About | AetherLearn",
  description: "AetherLearn runs small-group tutoring centres for English and Maths, Foundation to Year 10, on software we built for them.",
};

const CONTENTS = [
  { id: "what", label: "What AetherLearn is" },
  { id: "beliefs", label: "What we believe" },
  { id: "roles", label: "Who uses the software" },
  { id: "built", label: "How it is built" },
  { id: "next", label: "Talk to us" },
];

export default function AboutPage() {
  return (
    <MarketingShell>
      <DocPage eyebrow="About" title="About AetherLearn" meta="Our small-group tutoring centres, and the software they run on." contents={CONTENTS}>
        <DocSection id="what" title="What AetherLearn is">
          <p>
            AetherLearn runs small-group tutoring centres for English and Maths, Foundation to Year 10. Our groups are small, often with some students in
            the room and some online at the same time, and every student in the group works on their own lesson at their own level.
          </p>
          <p>
            We built the AetherLearn software to run our centres: sessions, students, families and fees in one place, with each centre&apos;s data kept
            apart. Other tutoring centres can use it too, by arrangement: see <Link href="/for-centres" className={proseLink}>For tutoring centres</Link>.
          </p>
        </DocSection>

        <DocSection id="beliefs" title="What we believe">
          <Terms
            items={[
              { term: "Small groups work best", detail: "Small-group tuition loses most of its benefit above 6–7 students, so the software warns above 6." },
              { term: "Level, not age", detail: `Students are placed by ability in each subject, and move up when a ${TERMS.levelTest} shows they are ready.` },
              { term: "Reward mastery, not activity", detail: "Points come from mastering lessons and reaching goals. There are no public rankings." },
              { term: "Families should know how it is going", detail: "Parents see levels, attendance and the notes tutors share after each session." },
              { term: "Privacy by default", detail: "Recordings and photos of written work need a parent's consent, and staff only see their own centre." },
            ]}
          />
        </DocSection>

        <DocSection id="roles" title="Who uses the software">
          <p>Eight roles, each with its own home page and permissions:</p>
          <Terms
            items={[
              { term: "Super admin", detail: "Runs the software across all centres." },
              { term: "Centre admin", detail: "Runs one centre: users, classes, courses, settings and approvals." },
              { term: "Supervisor", detail: "Oversees teaching and progress in a centre." },
              { term: "Finance admin", detail: "Invoices, payments and refunds for a centre." },
              { term: "Tutor", detail: "Plans and teaches sessions, marks work and follows up absences." },
              { term: "Assessor", detail: `Marks paper work, homework, lessons and ${TERMS.levelTest}s against rubrics.` },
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
            See <Link href="/features" className={proseLink}>what the software does</Link>, read{" "}
            <Link href="/privacy" className={proseLink}>how we handle data</Link>, or{" "}
            <Link href="/contact#book" className={proseLink}>book a demo</Link>.
          </p>
        </DocSection>
      </DocPage>
    </MarketingShell>
  );
}
