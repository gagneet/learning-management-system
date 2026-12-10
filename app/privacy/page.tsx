// @featuretrace:marketing-site — /privacy (template H, long form with a contents sidebar). "Your rights" (#rights) states the
// Australian access and correction rights (decision 9, 2026-12-10; replaces /gdpr); audit logs kept at least 7 years (decision 10).
// Layer: frontend
// Related: components/templates/DocPage.tsx, components/marketing/Prose.tsx, app/terms/page.tsx, components/Footer.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/templates";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { Bullets, Callout, DocSection, SubHeading, Terms, proseLink } from "@/components/marketing/Prose";

export const metadata: Metadata = {
  title: "Privacy Policy | AetherLearn",
  description: "How AetherLearn collects, uses, shares and protects personal information, including the audit trail.",
};

const CONTENTS = [
  { id: "introduction", label: "1. Introduction" },
  { id: "collect", label: "2. Information we collect" },
  { id: "audit", label: "3. Audit trail" },
  { id: "use", label: "4. How we use information" },
  { id: "sharing", label: "5. Sharing and disclosure" },
  { id: "security", label: "6. Data security" },
  { id: "rights", label: "7. Your rights" },
  { id: "children", label: "8. Children's privacy" },
  { id: "transfers", label: "9. International transfers" },
  { id: "changes", label: "10. Changes to this policy" },
  { id: "enquiries", label: "11. Enquiries and demo requests" },
  { id: "contact", label: "12. Contact us" },
];

const mail = (address: string) => (
  <a href={`mailto:${address}`} className={proseLink}>
    {address}
  </a>
);

export default function PrivacyPolicyPage() {
  return (
    <MarketingShell>
      <DocPage eyebrow="Legal" title="Privacy Policy" contents={CONTENTS}>
        <DocSection id="introduction" title="1. Introduction">
          <p>
            Welcome to the Learning Management System (&quot;LMS&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;). We are committed to protecting your personal
            information and your right to privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our
            learning management platform.
          </p>
        </DocSection>

        <DocSection id="collect" title="2. Information We Collect">
          <SubHeading>Personal Information</SubHeading>
          <p>We collect information that you provide directly to us, including:</p>
          <Bullets
            items={[
              "Name and contact information (email address, phone number)",
              "User credentials (username, password)",
              "Profile information (photo, bio, language preferences)",
              "Academic information (courses, progress, grades)",
              "Financial information (for payment processing)",
              "Special needs or accessibility requirements",
            ]}
          />
          <SubHeading>Usage Information</SubHeading>
          <p>We automatically collect certain information when you use our platform:</p>
          <Bullets
            items={[
              "Log data (IP address, browser type, pages visited)",
              "Device information (operating system, device identifiers)",
              "Learning activity (courses viewed, lessons completed, time spent)",
              "Session recordings (for live classes)",
            ]}
          />
        </DocSection>

        <DocSection id="audit" title="3. Comprehensive Audit Trail System">
          <Callout title="Important: all actions are logged">
            Our platform maintains a comprehensive audit trail of all actions performed within the system. This is a critical security and compliance feature
            that ensures accountability and enables us to protect your data.
          </Callout>
          <SubHeading>What is Logged</SubHeading>
          <p>Our audit system records the following information for every action:</p>
          <Terms
            items={[
              { term: "User Actions", detail: "All create, update, delete, approve, and reject operations" },
              { term: "User Identity", detail: "Who performed the action (user ID, name, role)" },
              { term: "Timestamp", detail: "When the action occurred" },
              { term: "Resource Details", detail: "What was changed (before and after states)" },
              { term: "IP Address", detail: "Where the action originated from" },
              { term: "Centre Changes", detail: "When users, students, or tutors change learning centres" },
              { term: "Data Integrity", detail: "Ensures no data is lost or corrupted during centre transfers" },
            ]}
          />
          <SubHeading>Why We Log Actions</SubHeading>
          <p>The audit trail serves several important purposes:</p>
          <Terms
            items={[
              { term: "Security", detail: "Detect and investigate unauthorized access or suspicious activity" },
              { term: "Privacy requests", detail: "Show what happened to your information when you ask" },
              { term: "Accountability", detail: "Track who made changes to sensitive information" },
              { term: "Data Protection", detail: "Prevent data loss during centre transfers" },
              { term: "Dispute Resolution", detail: "Provide evidence for resolving conflicts" },
              { term: "System Integrity", detail: "Monitor system health and detect errors" },
            ]}
          />
          <SubHeading>Who Can Access Audit Logs</SubHeading>
          <p>Audit logs are restricted to authorized personnel only:</p>
          <Bullets
            items={[
              "System Administrators (SUPER_ADMIN)",
              "Centre Administrators (CENTER_ADMIN) - for their centre only",
              "Centre Supervisors (CENTER_SUPERVISOR) - for their centre only",
              "You can request your own audit history at any time",
            ]}
          />
          <SubHeading>Audit Log Retention</SubHeading>
          <p>
            Audit logs are kept for at least 7 years, because they include financial records such as invoices, payments and refunds. There is no screen
            in AetherLearn that deletes them.
          </p>
        </DocSection>

        <DocSection id="use" title="4. How We Use Your Information">
          <p>We use the information we collect to:</p>
          <Bullets
            items={[
              "Provide, maintain, and improve our services",
              "Process your enrollments and track your progress",
              "Communicate with you about courses, updates, and support",
              "Personalize your learning experience",
              "Process payments and manage billing",
              "Comply with legal obligations",
              "Detect and prevent fraud or security issues",
              "Generate anonymized analytics and reports",
            ]}
          />
        </DocSection>

        <DocSection id="sharing" title="5. Information Sharing and Disclosure">
          <p>We do not sell your personal information. We may share your information with:</p>
          <Terms
            items={[
              { term: "Teachers and Instructors", detail: "To facilitate your learning experience" },
              { term: "Your Learning Centre", detail: "Administrators can view student data within their centre" },
              { term: "Service Providers", detail: "Third-party vendors who help us operate the platform" },
              { term: "Legal Authorities", detail: "When required by law or to protect rights and safety" },
              { term: "Parents/Guardians", detail: "For students under 18, we share progress information" },
            ]}
          />
          <SubHeading>Multi-Tenancy Isolation</SubHeading>
          <p>
            Our platform uses a multi-tenant architecture where each learning centre&apos;s data is completely isolated. Centre A cannot access Centre B&apos;s
            data, ensuring privacy and security.
          </p>
        </DocSection>

        <DocSection id="security" title="6. Data Security">
          <p>We implement industry-standard security measures to protect your information:</p>
          <Bullets
            items={[
              "Encryption in transit (HTTPS/TLS)",
              "Encryption at rest for sensitive data",
              "Regular security audits and penetration testing",
              "Role-based access control (RBAC)",
              "Comprehensive audit logging of all actions",
              "Secure authentication with bcrypt password hashing",
              "Regular backups and disaster recovery procedures",
            ]}
          />
        </DocSection>

        <DocSection id="rights" title="7. Your Rights">
          <p>Under the Australian Privacy Act 1988, you can ask for:</p>
          <Terms
            items={[
              { term: "Access (APP 12)", detail: "A copy of the personal information we hold about you, or about your child." },
              { term: "Correction (APP 13)", detail: "A fix to information that is wrong, out of date, incomplete or misleading." },
              { term: "Audit history", detail: "The audit history of your own account." },
            ]}
          />
          <SubHeading>How to ask</SubHeading>
          <Bullets
            items={[
              "Start with your tutoring centre. It runs your account and your child's records, and can show or correct most of them.",
              <>
                Or ask us through the <Link href="/contact" className={proseLink}>contact page</Link>, or email {mail("privacy@lms.gagneet.com")}.
              </>,
              "We may need to check who you are before we answer. If we can't do what you ask, we tell you why.",
            ]}
          />
          <p>
            If you are not happy with our answer, you can complain to the Office of the Australian Information Commissioner (OAIC).
          </p>
        </DocSection>

        <DocSection id="children" title="8. Children's Privacy">
          <p>
            We comply with COPPA and similar laws. For students under 13, we require parental consent before collecting personal information. Parents can
            review, modify, or delete their child&apos;s information at any time.
          </p>
        </DocSection>

        <DocSection id="transfers" title="9. International Data Transfers">
          <p>
            Some of the services we use to run the platform may store or process information outside Australia. We choose them with care and only send
            them what they need.
          </p>
        </DocSection>

        <DocSection id="changes" title="10. Changes to This Policy">
          <p>
            We may update this Privacy Policy from time to time. We will notify you of any material changes by posting the new policy on this page. Your
            continued use of the platform after changes constitutes acceptance of the updated policy.
          </p>
        </DocSection>

        <DocSection id="enquiries" title="11. Enquiries and Demo Requests">
          <p>
            When you book a demo or send an enquiry from this website, we keep what you type in the form (your name, email, phone if you give it, your
            child&apos;s school year, suburb or centre, and message), the time you agreed, and the internet address the request came from.
          </p>
          <Bullets
            items={[
              "We use it only to reply to you, arrange a demo, and stop spam.",
              "Only the people who run AetherLearn see it. It does not go on a mailing list and is not sold or shared.",
              <>To see, correct or delete it, email {mail("privacy@lms.gagneet.com")}.</>,
            ]}
          />
          <p>We aim to handle your personal information in line with the Australian Privacy Principles.</p>
        </DocSection>

        <DocSection id="contact" title="12. Contact Us">
          <p>If you have questions or concerns about this Privacy Policy or our data practices, please contact us:</p>
          <Terms
            items={[
              { term: "Email", detail: mail("privacy@lms.gagneet.com") },
              { term: "Website", detail: <a href="https://lms.gagneet.com" className={proseLink}>https://lms.gagneet.com</a> },
              { term: "Data Protection Officer", detail: "Available upon request" },
            ]}
          />
          <p>
            See also our <Link href="/terms" className={proseLink}>Terms of Service</Link> and <a href="#rights" className={proseLink}>Your rights</a> above.
          </p>
        </DocSection>
      </DocPage>
    </MarketingShell>
  );
}
