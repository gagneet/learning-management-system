// @featuretrace:marketing-site — /gdpr "Privacy & data" (template H, long form with a contents sidebar). Wording unchanged except the placeholder phone number, removed.
// Layer: frontend
// Related: components/templates/DocPage.tsx, components/marketing/Prose.tsx, app/privacy/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/templates";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { Bullets, DocSection, Terms, proseLink } from "@/components/marketing/Prose";

export const metadata: Metadata = {
  title: "GDPR Compliance | AetherLearn",
  description: "Your data protection rights and how to exercise them.",
};

const CONTENTS = [
  { id: "commitment", label: "Our commitment" },
  { id: "rights", label: "Your rights" },
  { id: "measures", label: "Data protection measures" },
  { id: "audit", label: "Audit trail" },
  { id: "exercise", label: "Exercise your rights" },
  { id: "dpa", label: "Data processing agreement" },
];

export default function GDPRPage() {
  return (
    <MarketingShell>
      <DocPage eyebrow="Privacy & data" title="GDPR Compliance" contents={CONTENTS}>
        <DocSection id="commitment" title="Our Commitment to GDPR">
          <p>
            We are committed to protecting your personal data and respecting your privacy rights in accordance with the General Data Protection Regulation
            (GDPR).
          </p>
        </DocSection>

        <DocSection id="rights" title="Your Rights Under GDPR">
          <Terms
            items={[
              { term: "Right to Access", detail: "You have the right to request copies of your personal data." },
              { term: "Right to Rectification", detail: "You have the right to request that we correct any information you believe is inaccurate." },
              { term: "Right to Erasure", detail: "You have the right to request that we erase your personal data, under certain conditions." },
              { term: "Right to Restrict Processing", detail: "You have the right to request that we restrict the processing of your personal data, under certain conditions." },
              { term: "Right to Data Portability", detail: "You have the right to request that we transfer the data that we have collected to another organization, or directly to you." },
              { term: "Right to Object", detail: "You have the right to object to our processing of your personal data, under certain conditions." },
            ]}
          />
        </DocSection>

        <DocSection id="measures" title="Data Protection Measures">
          <p>We implement appropriate technical and organizational measures to ensure a level of security appropriate to the risk, including:</p>
          <Bullets
            items={[
              "Encryption of personal data",
              "Regular security assessments",
              "Access controls and authentication",
              "Audit logging of all data access and modifications",
              "Regular backups and disaster recovery procedures",
            ]}
          />
        </DocSection>

        <DocSection id="audit" title="Audit Trail and Compliance">
          <p>All actions within our system are logged for security and compliance purposes. This audit trail includes:</p>
          <Bullets
            items={["User authentication and access events", "Data modifications and deletions", "Administrative actions", "Financial transactions"]}
          />
          <p>These logs are securely stored and accessible only to authorized personnel for security monitoring and compliance verification.</p>
        </DocSection>

        <DocSection id="exercise" title="Exercise Your Rights">
          <p>
            To exercise any of your GDPR rights, please contact us by email at{" "}
            <a href="mailto:privacy@lms.gagneet.com" className={proseLink}>
              privacy@lms.gagneet.com
            </a>
            . We will respond to your request within 30 days.
          </p>
        </DocSection>

        <DocSection id="dpa" title="Data Processing Agreement">
          <p>
            For educational institutions and organizations using our platform, we offer a Data Processing Agreement (DPA) that outlines our responsibilities as a
            data processor. Please <Link href="/contact" className={proseLink}>contact us</Link> for more information.
          </p>
          <p>
            Read our full <Link href="/privacy" className={proseLink}>Privacy Policy</Link>.
          </p>
        </DocSection>
      </DocPage>
    </MarketingShell>
  );
}
