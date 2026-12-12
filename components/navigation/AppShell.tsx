// @featuretrace:wayfinding — Signed-in page frame: picks the shell for the role (and a student's age tier), then page + footer.
// @featuretrace:app-shell — staff: sidebar + top bar · parent: top nav + child switcher · students: rail (5–8), tabs (9–13), dark sidebar (14+).
// Layer: frontend
// Data flow: auth() session → (STUDENT: dateOfBirth → studentTier) (PARENT: children + al_child cookie) → shellFor → frame (global)
// Related: lib/navigation.ts
//          lib/student-band.ts
//          components/shell/SideNav.tsx
//          components/shell/TopBar.tsx
//          components/shell/StudentTabs.tsx
//          components/shell/YoungRail.tsx
//          components/shell/ParentNav.tsx
//          app/dashboard/layout.tsx
//          app/admin/layout.tsx
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { shellFor } from "@/lib/navigation";
import { studentTier, type StudentTier } from "@/lib/student-band";
import { gamificationFor } from "@/lib/gamification-settings";
import { CHILD_COOKIE, selectedChild, type ChildRef } from "@/lib/parent-child";
import { Footer } from "@/components/Footer";
import { NavigationProvider } from "./NavigationProvider";
import { roleTintVars } from "./roleTint";
import { ShellUIProvider } from "@/components/shell/ShellUI";
import SideNav from "@/components/shell/SideNav";
import TopBar from "@/components/shell/TopBar";
import StudentTabs from "@/components/shell/StudentTabs";
import YoungRail from "@/components/shell/YoungRail";
import YoungBackRow from "@/components/shell/YoungBackRow";
import ParentNav from "@/components/shell/ParentNav";
import type { ShellUser } from "@/components/shell/AccountMenu";
import { supervisorMoneyFor } from "@/lib/supervisor-money";
import { centreTimezone } from "@/lib/academic/route-helpers";

export default async function AppShell({ children }: { children: ReactNode }) {
  const session = await auth();
  const u = session?.user;
  if (!u) return <NavigationProvider>{children}</NavigationProvider>; // pages redirect to /login themselves

  const user: ShellUser = { name: u.name ?? "", email: u.email ?? "", role: u.role, centreName: u.centerName };
  let tier: StudentTier | undefined;
  let kids: ChildRef[] = [];
  let selectedId: string | null = null;
  if (u.role === "STUDENT") {
    const [me, settings, tz] = await Promise.all([
      prisma.user.findUnique({ where: { id: u.id }, select: { dateOfBirth: true, avatar: true } }),
      gamificationFor(u.centerId),
      centreTimezone(u.centerId),
    ]);
    // The band is worked out from the date of birth on every render, so it moves on the 9th birthday (next page load).
    tier = studentTier(me?.dateOfBirth, new Date(), tz);
    user.avatar = me?.avatar;
    user.rewards = settings.enabled;
    // R2-9: ages 5–8 see Courses only when enrolled in one; older students keep the catalogue.
    if (tier === "tier1") user.courses = (await prisma.enrollment.count({ where: { userId: u.id } })) > 0;
  } else if (u.role === "PARENT") {
    const [rows, jar] = await Promise.all([
      prisma.user.findMany({ where: { parentId: u.id }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
      cookies(),
    ]);
    kids = rows.map((r) => ({ id: r.id, name: r.name ?? "Child" }));
    selectedId = selectedChild(kids, jar.get(CHILD_COOKIE)?.value)?.id ?? null;
  } else if (u.role === "TEACHER") {
    // The session this tutor is running now: the sidebar's "Live session" item (LIVE badge).
    const live = await prisma.session.findFirst({
      where: { tutorId: u.id, status: "LIVE" },
      select: { id: true, title: true },
      orderBy: { startTime: "desc" },
    });
    user.liveSession = live ? { href: `/dashboard/tutor/sessions/${live.id}/live`, title: live.title } : null;
  } else if (u.role === "CENTER_SUPERVISOR") {
    user.supervisorMoney = await supervisorMoneyFor(u.centerId);
  }
  const shell = shellFor(u.role, tier);
  const frame = { "data-shell": shell, "data-tier": tier, style: roleTintVars(u.role) };

  let body: ReactNode;
  if (shell === "staff" || shell === "teen") {
    body = (
      <div {...frame} className="flex min-h-screen">
        <SideNav user={user} dark={shell === "teen"} />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar role={u.role} />
          <div className="flex-1">{children}</div>
          <Footer variant={shell === "teen" ? "teen" : "app"} />
        </div>
      </div>
    );
  } else if (shell === "parent") {
    body = (
      <div {...frame} className="flex min-h-screen flex-col">
        <ParentNav user={user} kids={kids} selectedId={selectedId} />
        <div className="flex-1">{children}</div>
        <Footer variant="app" />
      </div>
    );
  } else if (shell === "middle") {
    body = (
      <div {...frame} className="flex min-h-screen flex-col">
        <StudentTabs user={user} />
        <div className="flex-1">{children}</div>
        <Footer variant="student" />
      </div>
    );
  } else {
    // Ages 5–8: rail (bottom bar on phones), one big Back on sub-pages, no footer.
    body = (
      <div {...frame} className="flex min-h-screen flex-col-reverse md:flex-row">
        <YoungRail user={user} />
        <div className="flex min-w-0 flex-1 flex-col">
          <YoungBackRow role={u.role} />
          <div className="flex-1">{children}</div>
        </div>
      </div>
    );
  }

  return (
    <NavigationProvider>
      <ShellUIProvider>{body}</ShellUIProvider>
    </NavigationProvider>
  );
}
