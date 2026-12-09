// @featuretrace:admin-screens — R2-12: /dashboard sends each role to its Home; the super admin's Home is built here.
// Layer: router
// Data flow: auth() → role redirect; SUPER_ADMIN → Prisma (every centre: counts, pending approvals, admin sign-ins, DB ping) → SuperAdminHome (global)
// Related: app/dashboard/SuperAdminHome.tsx, lib/version.ts, components/dashboard/config/dashboardActions.ts
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { APP_VERSION } from "@/lib/version";
import { formatInZone } from "@/lib/academic/timezone";
import { getActionCardsForRole } from "@/components/dashboard/config/dashboardActions";
import { SuperAdminHome } from "./SuperAdminHome";

const ago = (d: Date, now: Date) => {
  const h = Math.max(0, Math.round((now.getTime() - d.getTime()) / 3_600_000));
  return h < 48 ? `${h} h` : `${Math.round(h / 24)} d`;
};

export default async function DashboardPage() {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  // Redirect students to their enhanced dashboard
  if (user.role === "STUDENT") {
    redirect("/dashboard/student");
  }

  // Redirect teachers to their tutor dashboard
  if (user.role === "TEACHER") {
    redirect("/dashboard/tutor");
  }

  if (user.role === "ASSESSOR") {
    redirect("/dashboard/assessor");
  }

  // Redirect parents to their parent dashboard
  if (user.role === "PARENT") {
    redirect("/dashboard/parent");
  }

  // Redirect supervisors, finance admins, and center admins to supervisor dashboard
  if (user.role === "CENTER_SUPERVISOR" || user.role === "CENTER_ADMIN" || user.role === "FINANCE_ADMIN") {
    redirect("/dashboard/supervisor");
  }

  if (user.role !== "SUPER_ADMIN") redirect("/");

  // Every centre (the super admin's scope); the DB ping is the same check as /api/health.
  const dbOk = await prisma.$queryRaw`SELECT 1`.then(() => true, () => false);
  const [centres, pending, signIns, emptyPublished] = dbOk
    ? await Promise.all([
        prisma.center.findMany({
          select: {
            id: true,
            name: true,
            _count: {
              select: {
                users: { where: { role: "STUDENT", deactivatedAt: null } },
                classes: { where: { status: "ACTIVE" } },
              },
            },
            users: { where: { role: "TEACHER", deactivatedAt: null }, select: { id: true } },
          },
          orderBy: { name: "asc" },
        }),
        prisma.approvalRequest.findMany({
          where: { status: "PENDING" },
          select: { id: true, type: true, requestedByName: true, createdAt: true, centre: { select: { name: true } } },
          orderBy: { createdAt: "asc" },
          take: 8,
        }),
        prisma.adminLoginLog.findMany({
          select: { id: true, userName: true, email: true, role: true, success: true, createdAt: true, centre: { select: { name: true, timezone: true } } },
          orderBy: { createdAt: "desc" },
          take: 8,
        }),
        prisma.course.count({ where: { status: "PUBLISHED", modules: { none: { lessons: { some: {} } } } } }),
      ])
    : [[], [], [], 0];

  const now = new Date();
  return (
    <SuperAdminHome
      version={APP_VERSION}
      dbOk={dbOk}
      centres={centres.map((c) => ({ id: c.id, name: c.name, students: c._count.users, tutors: c.users.length, classes: c._count.classes }))}
      decisions={pending.map((a) => ({ id: a.id, type: a.type, centre: a.centre.name, requestedBy: a.requestedByName, age: ago(a.createdAt, now) }))}
      signIns={signIns.map((l) => ({
        id: l.id,
        name: l.userName ?? l.email,
        email: l.email,
        role: l.role,
        centre: l.centre.name,
        when: formatInZone(l.createdAt, l.centre.timezone, "dayDateTime"),
        success: l.success,
      }))}
      emptyPublished={emptyPublished}
      actions={getActionCardsForRole("SUPER_ADMIN", {})}
    />
  );
}
