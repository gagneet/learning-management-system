// @featuretrace:tutoring-capacity — Centre settings page: group size and lesson length.
// Layer: frontend
// Data flow: this page → prisma.center.findUnique → TutoringSettingsForm → PUT /api/academic/centre-settings (centre-scoped)
// Related: components/tutoring/TutoringSettingsForm.tsx
//          app/api/academic/centre-settings/route.ts
//          lib/tutoring/capacity.ts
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

export default async function CentreSettingsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session, Permissions.CENTRE_SETTINGS_MANAGE)) redirect("/dashboard");

  const { user } = session;
  const centre = await prisma.center.findUnique({
    where: { id: user.centerId },
    select: { name: true, settings: true },
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <main className="container mx-auto px-4 py-8 flex-1">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Centre Settings</h1>
        <p className="mb-8 text-gray-600 dark:text-gray-400">{centre?.name ?? "Your centre"} — tutoring groups, lessons and rewards</p>
        <section className="rounded-xl bg-white p-6 shadow dark:bg-gray-800" aria-labelledby="groups-heading">
          <h2 id="groups-heading" className="mb-4 text-xl font-bold text-gray-900 dark:text-white">Groups and lessons</h2>
          <TutoringSettingsForm initial={readTutoringSettings(centre?.settings ?? null)} ceiling={GROUP_SIZE_CEILING} />
        </section>
        <section className="mt-8 rounded-xl bg-white p-6 shadow dark:bg-gray-800" aria-labelledby="rewards-heading">
          <h2 id="rewards-heading" className="mb-4 text-xl font-bold text-gray-900 dark:text-white">Rewards</h2>
          <GamificationSettingsForm initial={readGamificationSettings(centre?.settings ?? null)} />
        </section>
        <section className="mt-8 rounded-xl bg-white p-6 shadow dark:bg-gray-800" aria-labelledby="privacy-heading">
          <h2 id="privacy-heading" className="mb-4 text-xl font-bold text-gray-900 dark:text-white">Privacy</h2>
          <PrivacySettingsForm initial={readPrivacySettings(centre?.settings ?? null)} />
        </section>
      </main>
    </div>
  );
}
