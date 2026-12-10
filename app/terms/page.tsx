// @featuretrace:marketing-site — /terms (template H, long form with a contents sidebar). Terms wording unchanged by the redesign.
// Layer: frontend
// Related: components/templates/DocPage.tsx, components/marketing/Prose.tsx, app/privacy/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/templates";
import { MarketingShell } from "@/components/marketing/MarketingShell";
import { Bullets, Callout, DocSection, SubHeading, Terms, proseLink } from "@/components/marketing/Prose";

export const metadata: Metadata = {
  title: "Terms of Service | AetherLearn",
  description: "The terms for using AetherLearn: accounts and roles, the audit trail, centre transfers, acceptable use, payments and liability.",
};

const CONTENTS = [
  { id: "acceptance", label: "1. Acceptance of terms" },
  { id: "accounts", label: "2. Accounts and roles" },
  { id: "audit", label: "3. Audit trail" },
  { id: "transfers", label: "4. Centre transfers" },
  { id: "acceptable-use", label: "5. Acceptable use" },
  { id: "ip", label: "6. Intellectual property" },
  { id: "payment", label: "7. Payment terms" },
  { id: "privacy", label: "8. Privacy" },
  { id: "availability", label: "9. Service availability" },
  { id: "termination", label: "10. Termination" },
  { id: "liability", label: "11. Disclaimers and liability" },
  { id: "indemnification", label: "12. Indemnification" },
  { id: "law", label: "13. Governing law" },
  { id: "changes", label: "14. Changes to terms" },
  { id: "contact", label: "15. Contact" },
];

const mail = (address: string) => (
  <a href={`mailto:${address}`} className={proseLink}>
    {address}
  </a>
);

export default function TermsOfServicePage() {
  return (
    <MarketingShell>
      <DocPage eyebrow="Legal" title="Terms of Service" contents={CONTENTS}>
        <DocSection id="acceptance" title="1. Acceptance of Terms">
          <p>
            By accessing or using the Learning Management System (&quot;LMS&quot;, &quot;Platform&quot;, &quot;Service&quot;), you agree to be bound by these Terms of
            Service (&quot;Terms&quot;). If you do not agree to these Terms, please do not use our Service.
          </p>
          <p>
            These Terms constitute a legally binding agreement between you and LMS. We reserve the right to modify these Terms at any time, and your continued
            use of the Service constitutes acceptance of any changes.
          </p>
        </DocSection>

        <DocSection id="accounts" title="2. User Accounts and Roles">
          <SubHeading>Account Creation</SubHeading>
          <p>To use our Service, you must create an account with accurate and complete information. You are responsible for:</p>
          <Bullets
            items={[
              "Maintaining the confidentiality of your login credentials",
              "All activities that occur under your account",
              "Notifying us immediately of any unauthorized access",
              "Ensuring your contact information is current",
            ]}
          />
          <SubHeading>User Roles</SubHeading>
          <p>The Platform supports distinct user roles, each with specific permissions:</p>
          <Terms
            items={[
              { term: "SUPER_ADMIN", detail: "Full system access across all learning centres" },
              { term: "CENTER_ADMIN", detail: "Administrative control within their learning centre" },
              { term: "CENTER_SUPERVISOR", detail: "Supervisory access within their learning centre" },
              { term: "FINANCE_ADMIN", detail: "Financial management and billing oversight" },
              { term: "TEACHER", detail: "Course creation and student management" },
              { term: "ASSESSOR", detail: "Marking submitted work and tests against rubrics" },
              { term: "PARENT", detail: "View children's progress and academic information" },
              { term: "STUDENT", detail: "Course enrollment and learning activities" },
            ]}
          />
        </DocSection>

        <DocSection id="audit" title="3. Audit Trail and Accountability">
          <Callout title="Important: all actions are monitored">
            By using this Platform, you acknowledge and agree that all your actions are logged in our comprehensive audit trail system for security, compliance,
            and accountability purposes.
          </Callout>
          <SubHeading>What This Means for You</SubHeading>
          <Bullets
            items={[
              "Every action you perform (create, update, delete, view) is recorded with your user ID, timestamp, and IP address",
              "Changes to sensitive information (grades, financial records, user data) are tracked with before/after states",
              "Centre transfers for students and tutors are fully audited to prevent data loss or corruption",
              "Administrators can view audit logs for their centre to ensure compliance and investigate issues",
              "You can request your own audit history at any time",
            ]}
          />
          <SubHeading>Purpose of Audit Trail</SubHeading>
          <p>The audit trail serves to:</p>
          <Bullets
            items={[
              "Protect the integrity and security of user data",
              "Ensure accountability for all actions performed on the Platform",
              "Answer privacy and access requests",
              "Investigate and resolve disputes or issues",
              "Prevent unauthorized access and data breaches",
              "Maintain a complete history of data changes",
            ]}
          />
        </DocSection>

        <DocSection id="transfers" title="4. Centre Transfers and Data Integrity">
          <Callout title="Important notice">
            Tutors, students, and other users may change learning centres during their use of the Platform. All such transfers are fully audited and tracked.
          </Callout>
          <SubHeading>Data Protection During Transfers</SubHeading>
          <p>When a user transfers between centres:</p>
          <Bullets
            items={[
              "All historical data is preserved and remains accessible",
              "A complete audit log records the transfer, including who authorized it and when",
              "Academic records, progress, and achievements are maintained",
              "Financial records and billing history are preserved",
              "Previous centre administrators lose access to the user's current data",
              "New centre administrators gain access according to role permissions",
            ]}
          />
          <SubHeading>Your Responsibilities</SubHeading>
          <p>When transferring centres, you agree to:</p>
          <Bullets
            items={[
              "Notify your current centre in advance when possible",
              "Complete any outstanding obligations before transferring",
              "Update your profile information with the new centre",
              "Understand that access permissions may change based on the new centre's policies",
            ]}
          />
        </DocSection>

        <DocSection id="acceptable-use" title="5. Acceptable Use Policy">
          <p>You agree NOT to:</p>
          <Bullets
            items={[
              "Use the Service for any illegal or unauthorized purpose",
              "Attempt to gain unauthorized access to any part of the Service",
              "Interfere with or disrupt the Service or servers",
              "Upload viruses, malware, or malicious code",
              "Harvest or collect information about other users",
              "Share your account credentials with others",
              "Impersonate another person or entity",
              "Post inappropriate, offensive, or harmful content",
              "Attempt to circumvent security measures or audit logging",
              "Access data from another learning centre without authorization",
            ]}
          />
        </DocSection>

        <DocSection id="ip" title="6. Intellectual Property">
          <SubHeading>Our Content</SubHeading>
          <p>
            The Platform, including its design, features, and functionality, is owned by LMS and protected by copyright, trademark, and other intellectual
            property laws. You may not copy, modify, distribute, or create derivative works without our written permission.
          </p>
          <SubHeading>Your Content</SubHeading>
          <p>
            You retain ownership of content you create or upload to the Platform (courses, assignments, posts, etc.). By uploading content, you grant us a
            license to use, store, and display that content as necessary to provide the Service.
          </p>
        </DocSection>

        <DocSection id="payment" title="7. Payment Terms">
          <p>If you purchase services through the Platform:</p>
          <Bullets
            items={[
              "All fees are stated in USD unless otherwise specified",
              "Payment is due as specified in your fee plan or invoice",
              "Late payments may incur additional charges",
              "Refunds are handled according to our refund policy",
              "Refund requests require approval from authorized administrators",
              "All financial transactions are logged in the audit trail",
            ]}
          />
        </DocSection>

        <DocSection id="privacy" title="8. Privacy and Data Protection">
          <p>
            Your privacy is important to us. Our <Link href="/privacy" className={proseLink}>Privacy Policy</Link> explains how we collect, use, and protect
            your personal information, including details about our comprehensive audit trail system.
          </p>
          <p>Key points:</p>
          <Bullets
            items={[
              "All actions are logged for security and compliance",
              "Multi-tenant architecture ensures data isolation between centres",
              "Audit logs are kept for at least 7 years (they include financial records); there is no screen in AetherLearn that deletes them",
              "You can request your audit history at any time",
            ]}
          />
        </DocSection>

        <DocSection id="availability" title="9. Service Availability">
          <p>
            We strive to provide reliable service, but we do not guarantee uninterrupted access. The Service may be unavailable due to maintenance, updates, or
            circumstances beyond our control.
          </p>
          <p>We are not liable for any loss or damage resulting from Service downtime.</p>
        </DocSection>

        <DocSection id="termination" title="10. Termination">
          <SubHeading>By You</SubHeading>
          <p>
            You may terminate your account at any time by contacting us. Upon termination, your access to the Service will cease, but audit logs are kept for
            at least 7 years.
          </p>
          <SubHeading>By Us</SubHeading>
          <p>
            We may suspend or terminate your account if you violate these Terms or engage in fraudulent activity. Termination will be logged in the audit trail.
          </p>
        </DocSection>

        <DocSection id="liability" title="11. Disclaimers and Limitations of Liability">
          <Callout title="Disclaimer">
            THE SERVICE IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED. WE DO NOT WARRANT THAT
            THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE, OR SECURE.
          </Callout>
          <p>
            TO THE MAXIMUM EXTENT PERMITTED BY LAW, WE SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES ARISING FROM
            YOUR USE OF THE SERVICE.
          </p>
        </DocSection>

        <DocSection id="indemnification" title="12. Indemnification">
          <p>
            You agree to indemnify and hold harmless LMS, its officers, directors, employees, and agents from any claims, damages, losses, liabilities, and
            expenses (including legal fees) arising from your use of the Service or violation of these Terms.
          </p>
        </DocSection>

        <DocSection id="law" title="13. Governing Law">
          <p>
            These Terms are governed by and construed in accordance with the laws of the jurisdiction in which LMS operates, without regard to conflict of law
            principles.
          </p>
        </DocSection>

        <DocSection id="changes" title="14. Changes to Terms">
          <p>
            We may update these Terms from time to time. Material changes will be communicated through the Platform or via email. Your continued use of the
            Service after changes indicates acceptance of the updated Terms.
          </p>
        </DocSection>

        <DocSection id="contact" title="15. Contact Information">
          <p>If you have questions about these Terms, please contact us:</p>
          <Terms
            items={[
              { term: "Email", detail: mail("legal@lms.gagneet.com") },
              { term: "Support", detail: mail("support@lms.gagneet.com") },
              { term: "Website", detail: <a href="https://lms.gagneet.com" className={proseLink}>https://lms.gagneet.com</a> },
            ]}
          />
        </DocSection>
      </DocPage>
    </MarketingShell>
  );
}
