// @featuretrace:tutoring-capacity — Centre settings page: group size and lesson length.
// @featuretrace:p7-admin — Template F: sectioned settings (tutoring, rewards switch, supervisor money (D5), privacy, devices); each section saves on its own.
// @featuretrace:payment-instructions — "Payments": how families pay their invoices (bank transfer, BPAY, at the centre).
// @featuretrace:mastery-rules — "Ending sessions" → "Advance or repeat": the centre's pass mark and time factor; the organisation's band (super admin).
// @featuretrace:school-terms — "School terms": the centre's term dates for this year and next (R2-4), pre-filled with NSW dates.
// @featuretrace:session-close-settings — "Ending sessions": the centre's reopen window and wrap-up expiry (centre admin, supervisor), organisation defaults (super admin).
// Layer: frontend
// Data flow: this page → prisma.center.findUnique → TutoringSettingsForm → PUT /api/academic/centre-settings (centre-scoped)
// Related: components/tutoring/TutoringSettingsForm.tsx
//          app/api/academic/centre-settings/route.ts
//          lib/tutoring/capacity.ts
//          components/templates/FormPage.tsx
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import TutoringSettingsForm from "@/components/tutoring/TutoringSettingsForm";
import PrivacySettingsForm from "@/components/PrivacySettingsForm";
import { readPrivacySettings } from "@/lib/centre-privacy";
import { GROUP_SIZE_CEILING, readTutoringSettings } from "@/lib/tutoring/capacity";
import GamificationSettingsForm from "@/components/GamificationSettingsForm";
import { readGamificationSettings } from "@/lib/gamification-settings";
import SupervisorMoneyForm from "@/components/SupervisorMoneyForm";
import PaymentInstructionsForm from "@/components/PaymentInstructionsForm";
import { readPaymentInstructions } from "@/lib/payment-instructions";
import { readSupervisorMoney } from "@/lib/supervisor-money";
import CentreDeviceToggle from "@/components/CentreDeviceToggle";
import { FormPage, FormSection } from "@/components/templates";
import SessionCloseSettingsForm from "@/components/tutoring/SessionCloseSettingsForm";
import { CLOSE_LIMITS, orgCloseSettings, readCentreOverride } from "@/lib/tutoring/close-settings";
import MasteryRulesForm from "@/components/tutoring/MasteryRulesForm";
import { centreBand } from "@/lib/tutoring/mastery-rules";
import { centreMasteryRules } from "@/lib/tutoring/mastery-rules-db";
import ReviewReportsForm from "@/components/tutoring/ReviewReportsForm";
import { readReviewReports } from "@/lib/tutoring/session-report";
import SchoolTermsForm from "@/components/SchoolTermsForm";
import { termsFor } from "@/lib/academic/school-terms";
import { centreTimezone, zonedParts } from "@/lib/academic/route-helpers";

export default async function CentreSettingsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  // Supervisors manage only "Ending sessions" (WF-3); everything else needs the centre settings permission.
  const full = hasPermission(session, Permissions.CENTRE_SETTINGS_MANAGE);
  const closing = hasPermission(session, Permissions.SESSION_CLOSE_SETTINGS_MANAGE);
  if (!full && !closing) redirect("/dashboard");

  const { user } = session;
  const centre = await prisma.center.findUnique({
    where: { id: user.centerId },
    select: { name: true, settings: true },
  });
  const settings = centre?.settings ?? null;
  const [organisation, mastery] = closing ? await Promise.all([orgCloseSettings(), centreMasteryRules(user.centerId)]) : [null, null];
  const ending = organisation && (
    <FormSection as="section" id="ending-sessions" title="Ending sessions" description="Reopening an ended session, how long a wrap-up stays open, and when it suggests Advance">
      <SessionCloseSettingsForm limits={CLOSE_LIMITS} scope="centre" initial={readCentreOverride(settings)} organisation={organisation} />
      {mastery && (
        <div className="mt-6 border-t border-line-soft pt-6 dark:border-gray-700">
          <h3 className="mb-3 text-sm font-semibold text-ink dark:text-white">Advance or repeat</h3>
          <MasteryRulesForm
            scope="centre"
            initial={mastery.own}
            band={centreBand(mastery.org)}
            standard={{ passMark: mastery.org.passMark.min, timeFactor: mastery.org.timeFactor.min }}
          />
        </div>
      )}
      {/* WF-3f: centre admins decide whether reports wait for a supervisor (the reviewers don't switch their own review off). */}
      {full && (
        <div className="mt-6 border-t border-line-soft pt-6 dark:border-gray-700">
          <ReviewReportsForm initial={readReviewReports(settings)} />
        </div>
      )}
      {user.role === "SUPER_ADMIN" && (
        <div className="mt-6 border-t border-line-soft pt-6 dark:border-gray-700">
          <h3 className="mb-3 text-sm font-semibold text-ink dark:text-white">Organisation defaults (all centres)</h3>
          <SessionCloseSettingsForm limits={CLOSE_LIMITS} scope="organisation" initial={organisation} />
          {mastery && (
            <div className="mt-6">
              <h4 className="mb-3 text-sm font-semibold text-ink dark:text-white">Advance or repeat: pass mark and time allowed</h4>
              <MasteryRulesForm scope="organisation" initial={mastery.org} />
            </div>
          )}
        </div>
      )}
    </FormSection>
  );
  if (!full) {
    return (
      <FormPage eyebrow={centre?.name ?? "Your centre"} title="Centre Settings" description="Ending sessions: reopening, wrap-ups and the pass mark.">
        {ending}
      </FormPage>
    );
  }

  const thisYear = zonedParts(new Date(), await centreTimezone(user.centerId)).year;
  return (
    <FormPage
      eyebrow={centre?.name ?? "Your centre"}
      title="Centre Settings"
      description={
        user.role === "SUPER_ADMIN"
          ? `Settings of ${centre?.name ?? "your home centre"} (your home centre), and the organisation defaults for all centres under Ending sessions. Each section saves on its own.`
          : "Tutoring groups and lessons, school terms, rewards, payments, staff access, privacy and shared devices. Each section saves on its own."
      }
    >
      <FormSection as="section" id="tutoring" title="Tutoring" description="Group sizes and lesson length">
        <TutoringSettingsForm initial={readTutoringSettings(settings)} ceiling={GROUP_SIZE_CEILING} />
      </FormSection>
      <FormSection as="section" id="school-terms" title="School terms" description="This year's and next year's term dates">
        <SchoolTermsForm years={[thisYear, thisYear + 1].map((y) => ({ year: y, ...termsFor(settings, y) }))} />
      </FormSection>
      {ending}
      <FormSection as="section" id="rewards" title="Rewards" description="XP, levels, badges and the prize shop">
        <GamificationSettingsForm initial={readGamificationSettings(settings)} />
      </FormSection>
      <FormSection as="section" id="payments" title="Payments" description="How families pay their invoices">
        <PaymentInstructionsForm initial={readPaymentInstructions(settings)} />
      </FormSection>
      <FormSection as="section" id="staff-access" title="Staff access" description="What centre supervisors can see">
        <SupervisorMoneyForm initial={readSupervisorMoney(settings)} />
      </FormSection>
      <FormSection as="section" id="privacy" title="Privacy" description="What families can see">
        <PrivacySettingsForm initial={readPrivacySettings(settings)} />
      </FormSection>
      <FormSection as="section" id="devices" title="Devices" description="This device only: set it on each shared tablet or computer">
        <CentreDeviceToggle />
      </FormSection>
    </FormPage>
  );
}
