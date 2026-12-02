// @featuretrace:tutoring-capacity — Centre settings page: group size and lesson length.
// @featuretrace:p7-admin — Template F: sectioned settings (tutoring, rewards switch, supervisor money (D5), privacy, devices); each section saves on its own.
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
import { readSupervisorMoney } from "@/lib/supervisor-money";
import CentreDeviceToggle from "@/components/CentreDeviceToggle";
import { FormPage, FormSection } from "@/components/templates";

export default async function CentreSettingsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session, Permissions.CENTRE_SETTINGS_MANAGE)) redirect("/dashboard");

  const { user } = session;
  const centre = await prisma.center.findUnique({
    where: { id: user.centerId },
    select: { name: true, settings: true },
  });
  const settings = centre?.settings ?? null;

  return (
    <FormPage eyebrow={centre?.name ?? "Your centre"} title="Centre Settings" description="Tutoring groups and lessons, rewards, staff access, privacy and shared devices. Each section saves on its own.">
      <FormSection as="section" id="tutoring" title="Tutoring" description="Group sizes and lesson length">
        <TutoringSettingsForm initial={readTutoringSettings(settings)} ceiling={GROUP_SIZE_CEILING} />
      </FormSection>
      <FormSection as="section" id="rewards" title="Rewards" description="XP, levels, badges and the prize shop">
        <GamificationSettingsForm initial={readGamificationSettings(settings)} />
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
