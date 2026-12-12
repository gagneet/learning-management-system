// @featuretrace:marketing-site — /contact (template H): the Book a demo form (WEB-2), then support, privacy and legal channels.
// Layer: frontend
// Data flow: EnquiryForm → sendEnquiry (app/contact/actions.ts) → Enquiry (global)
// Related: components/Header.tsx ("Book a demo" links to #book), app/contact/EnquiryForm.tsx, app/support/page.tsx
// Tests: tests/api/enquiry-form.test.ts, tests/api/marketing-routes.test.ts
import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/templates";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { DocSection, Terms, proseLink } from "@/components/marketing/Prose";
import { EnquiryForm } from "./EnquiryForm";

export const metadata: Metadata = {
  title: "Contact | AetherLearn",
  description: "Book a demo of AetherLearn for your child or your own tutoring centre, get support, or send a privacy request.",
};

const SUPPORT = "support@lms.gagneet.com";

export default function ContactPage() {
  return (
    <MarketingShell>
      <DocPage eyebrow="Contact" title="Contact us" meta="Book a demo, or ask us anything. Signed-in users can also raise a support ticket.">
        <DocSection id="book" title="Book a demo">
          <p>
            Parents: tell us your child&apos;s school year and what they find hard. Other tutoring centres: tell us where you are and how you run
            your sessions. We reply by email and show you the parts that matter to you.
          </p>
          <EnquiryForm />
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
