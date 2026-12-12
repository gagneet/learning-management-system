// @featuretrace:marketing-site — /for-centres (template H): the AetherLearn software, which our own centres run on, offered to other tutoring centres by arrangement.
// Layer: frontend
// Data flow: static copy + lib/marketing/features.ts → DocPage (global)
// Related: components/marketing/HomeContent.tsx (links here), app/contact/page.tsx (#book), tasks/site/for-centres-agreement-outline.md (owner's lawyer; unpublished)
// Tests: tests/api/marketing-routes.test.ts
// Copy rule: only what the product does today. No prices, no agreement clauses: the terms come from the owner, in writing.
import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { DocPage } from "@/components/templates/DocPage";
import { Bullets, DocSection, Terms, proseLink } from "@/components/marketing/Prose";
import { FEATURES } from "@/lib/marketing/features";
import { TERMS } from "@/lib/curriculum/terms";

export const metadata: Metadata = {
  title: "For tutoring centres | AetherLearn",
  description: "The software our AetherLearn centres run on is available to other tutoring centres by arrangement. Book a demo.",
};

const CONTENTS = [
  { id: "what", label: "What we offer" },
  { id: "features", label: "What the software does" },
  { id: "yours", label: "Your centre stays yours" },
  { id: "agreement", label: "How it works" },
  { id: "next", label: "Talk to us" },
];

export default function ForCentresPage() {
  return (
    <MarketingShell>
      <DocPage
        eyebrow="For tutoring centres"
        title="Run your centre on AetherLearn"
        meta="The software our own centres run on, available to other tutoring centres by arrangement."
        contents={CONTENTS}
      >
        <DocSection id="what" title="What we offer">
          <p>
            AetherLearn runs its own small-group tutoring centres, and we built the AetherLearn software to run them: planning each student&apos;s lesson,
            hybrid groups in the room and online, marking, catch-ups, reports for families, and fees. Other tutoring centres can use the same software
            for their own students and families, by arrangement with us.
          </p>
        </DocSection>

        <DocSection id="features" title="What the software does">
          <Terms
            items={FEATURES.map((f) => ({
              term: f.title,
              detail: (
                <>
                  {f.summary}{" "}
                  <Link href={`/features/${f.slug}`} className={proseLink}>
                    More about {f.title}
                  </Link>
                </>
              ),
            }))}
          />
          <p>
            Lessons follow a {TERMS.map} for English and Mathematics from Foundation to Year 10, aligned to the Australian Curriculum (version 9.0).
          </p>
        </DocSection>

        <DocSection id="yours" title="Your centre stays yours">
          <Bullets
            items={[
              "Your students, families, sessions and invoices belong to your centre. Your staff see only your centre, and our centres' staff never see yours.",
              "You set your own group size, lesson length, timezone and rewards.",
              `You can write your own level lessons and ${TERMS.levelTest}s; they replace ours for your centre only.`,
              "Your families sign in to see their own children's sessions, reports, levels and invoices.",
            ]}
          />
        </DocSection>

        <DocSection id="agreement" title="How it works">
          <p>
            A centre uses AetherLearn under a written agreement with us. It sets out how the software is licensed, who owns your centre&apos;s data, how
            the AetherLearn name may be used, fees, support, and how the agreement can end. We send the terms when you enquire. Nothing on this page is
            an offer.
          </p>
        </DocSection>

        <DocSection id="next" title="Talk to us">
          <p>
            Tell us where your centre is and how you run your sessions, and we will show you the parts that matter to you.{" "}
            <Link href="/contact#book" className={proseLink}>
              Book a demo
            </Link>{" "}
            or read the <Link href="/docs" className={proseLink}>documentation</Link> for each role.
          </p>
        </DocSection>
      </DocPage>
    </MarketingShell>
  );
}
