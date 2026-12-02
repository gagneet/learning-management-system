// @featuretrace:marketing-site — /contact (template H): book a demo, get support, privacy and legal requests, all by email.
// Layer: frontend
// Related: components/Header.tsx ("Book a demo" links here), app/support/page.tsx
// No contact form: there is no endpoint behind one, so the page offers the real channels (email, in-app tickets).
import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { DocPage } from "@/components/templates";
import { MarketingShell, pillPrimary } from "@/components/marketing/MarketingShell";
import { Bullets, DocSection, Terms, proseLink } from "@/components/marketing/Prose";

export const metadata: Metadata = {
  title: "Contact | AetherLearn",
  description: "Book a demo of AetherLearn, get support, or send a privacy or legal request.",
};

const SUPPORT = "support@lms.gagneet.com";

export default function ContactPage() {
  return (
    <MarketingShell>
      <DocPage eyebrow="Contact" title="Contact us" meta="We answer by email. Signed-in users can also raise a support ticket.">
        <DocSection id="demo" title="Book a demo">
          <p>Email us and we will arrange a walk-through. It helps to tell us:</p>
          <Bullets
            items={[
              "your centre's name and where it is,",
              "how many tutors and students you have, and whether you teach in person, online or both,",
              "what you use today for sessions, progress and fees.",
            ]}
          />
          <div>
            <a href={`mailto:${SUPPORT}?subject=${encodeURIComponent("Demo request")}`} className={pillPrimary}>
              <Mail className="h-4 w-4" aria-hidden="true" />
              Email us to book a demo
            </a>
          </div>
        </DocSection>

        <DocSection id="support" title="Help with your account">
          <p>
            Parents, tutors and centre staff can raise a support ticket from <strong>Support Tickets</strong> after signing in; your centre sees it and
            replies there. Students should ask their tutor. For anything else, email{" "}
            <a href={`mailto:${SUPPORT}`} className={proseLink}>{SUPPORT}</a>.
          </p>
          <p>
            Many questions are answered in <Link href="/support" className={proseLink}>Help &amp; support</Link> and the{" "}
            <Link href="/docs" className={proseLink}>documentation</Link>.
          </p>
        </DocSection>

        <DocSection id="other" title="Privacy and legal">
          <Terms
            items={[
              { term: "Privacy requests", detail: <a href="mailto:privacy@lms.gagneet.com" className={proseLink}>privacy@lms.gagneet.com</a> },
              { term: "Legal", detail: <a href="mailto:legal@lms.gagneet.com" className={proseLink}>legal@lms.gagneet.com</a> },
            ]}
          />
        </DocSection>
      </DocPage>
    </MarketingShell>
  );
}
