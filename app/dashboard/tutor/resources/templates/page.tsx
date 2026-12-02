// @featuretrace:tutor-resources — Lesson templates (template B): the tutor's recurring session structures.
// Layer: frontend
// Data flow: auth() → prisma.sessionTemplate (tutorId = me) → table
// Related: app/dashboard/tutor/resources/page.tsx
import { redirect } from "next/navigation";
import type { DayOfWeek } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import EmptyState from "@/components/list/EmptyState";
import { DataTable, ListPage, TD, TH } from "@/components/templates";
import { Chip } from "@/components/ui/Chip";
import { ModeChip } from "@/components/tutoring/SessionListParts";

const DAY: Record<DayOfWeek, string> = {
  MONDAY: "Monday", TUESDAY: "Tuesday", WEDNESDAY: "Wednesday", THURSDAY: "Thursday", FRIDAY: "Friday", SATURDAY: "Saturday", SUNDAY: "Sunday",
};

export default async function LessonTemplatesPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER" && user.role !== "CENTER_ADMIN" && user.role !== "SUPER_ADMIN") redirect("/dashboard");

  // Bounded: one tutor's own templates (UX-7 rule: no list without take unless bounded and said so).
  const templates = await prisma.sessionTemplate.findMany({
    where: { tutorId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <ListPage eyebrow="Resources" title="Lesson Templates" description="Your recurring session structures.">
      {templates.length === 0 ? (
        <EmptyState filtered={false} clearHref="/dashboard/tutor/resources/templates" none="No templates yet. They appear here once they are set up for your centre." />
      ) : (
        <DataTable caption="Your session templates" minWidth={680}>
          <thead>
            <tr>
              <th scope="col" className={TH}>Template</th>
              <th scope="col" className={TH}>When</th>
              <th scope="col" className={TH}>Mode</th>
              <th scope="col" className={`${TH} text-right`}>Capacity</th>
              <th scope="col" className={TH}>Status</th>
            </tr>
          </thead>
          <tbody>
            {templates.map((t) => (
              <tr key={t.id}>
                <td className={TD}>
                  <span className="font-medium">{t.title || "Untitled template"}</span>
                  {t.description && <p className="line-clamp-2 max-w-md text-xs text-ink-2 dark:text-gray-300">{t.description}</p>}
                </td>
                <td className={`${TD} whitespace-nowrap`}>
                  {DAY[t.dayOfWeek]}
                  <span className="block font-mono text-xs text-ink-2 dark:text-gray-300">{t.startTime}–{t.endTime}</span>
                </td>
                <td className={TD}><ModeChip mode={t.sessionMode} physicalLocation={null} /></td>
                <td className={`${TD} text-right font-mono`}>{t.maxCapacity}</td>
                <td className={TD}>{t.isActive ? <Chip bg="#E9F5EE" ink="#1F5C39">Active</Chip> : <Chip>Inactive</Chip>}</td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </ListPage>
  );
}
