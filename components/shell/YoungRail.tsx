"use client";
// @featuretrace:app-shell — Ages 5–8: 124 px icon rail (owl, Home/Learn/Stars/Map tiles, round Help), no breadcrumbs.
// Layer: frontend
// Data flow: pathname → active tile; sub-pages get one big Back (Wayfinding variant "young") from the page frame
// Review 3 (M-3): below 768 px the tiles share the bottom bar (flex-1, at most 64 px) so five tiles, the avatar and
// Help fit a 390 px phone; a wider bar made the phone zoom out and pushed the bar below the screen.
// R2-9: a Courses tile only when the student is enrolled in a course (ShellUser.courses, set by AppShell).
// Related: components/shell/AppShellFrame.tsx
//          components/shell/Breadcrumbs.tsx
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Hand, Home, Map, Rocket, Star, type LucideIcon } from "lucide-react";
import AccountMenu, { COURSES_HREF, showsNavItem, type ShellUser } from "./AccountMenu";

interface Tile {
  label: string;
  href: string;
  Icon: LucideIcon;
  /** Pastel tile when not current. */
  bg: string;
  ink: string;
}

/** One word each, read aloud by the label. Home is solid teal when you are on it. */
export const YOUNG_TILES: Tile[] = [
  { label: "Home", href: "/dashboard/student", Icon: Home, bg: "#E1F2F1", ink: "#0E6E78" },
  { label: "Learn", href: "/dashboard/student/homework", Icon: Rocket, bg: "#FFEBD2", ink: "#9A4A0C" },
  { label: "Stars", href: "/dashboard/student/gamification", Icon: Star, bg: "#FFF1B8", ink: "#7A5A00" },
  { label: "Map", href: "/dashboard/student/assessment", Icon: Map, bg: "#E6EEFB", ink: "#1E4A94" },
  // R2-9: only for a student enrolled in a course (AppShell sets user.courses for this band).
  { label: "Courses", href: COURSES_HREF, Icon: BookOpen, bg: "#F1E8FA", ink: "#5B2E91" },
];

/** The tiles this student can use: no awards while rewards are off, no Courses without an enrolment. */
export const youngTiles = (user: Pick<ShellUser, "rewards" | "courses">): Tile[] => YOUNG_TILES.filter((t) => showsNavItem(user, t.href));

const isOn = (pathname: string, href: string) => (href === "/dashboard/student" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

export default function YoungRail({ user }: { user: ShellUser }) {
  const pathname = usePathname();
  return (
    <aside
      aria-label="Sidebar"
      className="sticky bottom-0 z-40 flex shrink-0 items-center gap-1.5 border-t-[3px] border-[#F3E4C6] bg-white px-2 py-2 print:hidden md:top-0 md:gap-3 md:h-screen md:w-[124px] md:flex-col md:border-r-[3px] md:border-t-0 md:px-0 md:py-5 dark:border-gray-700 dark:bg-gray-800"
    >
      <Link href="/dashboard/student" aria-label="AetherLearn home" className="hidden md:block">
        <Image src="/aetherlearn-favicon.png" alt="" width={64} height={64} className="h-16 w-16 object-contain" priority />
      </Link>
      <nav aria-label="Main" className="min-w-0 flex-1 md:flex-none">
        <ul className="flex justify-around gap-1 md:flex-col md:gap-3">
          {youngTiles(user).map((t) => {
            const on = isOn(pathname, t.href);
            return (
              <li key={t.href} className="min-w-0 max-w-16 flex-1 md:max-w-none md:flex-none">
                <Link
                  href={t.href}
                  aria-current={on ? "page" : undefined}
                  className="flex h-14 w-full flex-col items-center justify-center gap-1 rounded-[20px] text-[11px] font-semibold sm:text-[13px] md:h-[84px] md:w-[84px] md:rounded-[26px]"
                  style={on ? { background: "#0E7C86", color: "#fff" } : { background: t.bg, color: t.ink }}
                >
                  <t.Icon className="h-6 w-6 md:h-[34px] md:w-[34px]" aria-hidden="true" />
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="flex shrink-0 items-center gap-1.5 md:mt-auto md:flex-col md:gap-3">
        <AccountMenu user={user} variant="rail" />
        <Link
          href="/dashboard/student/help"
          data-primary
          className="flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-full bg-need-help text-[12px] font-semibold text-white shadow-[0_6px_0_#9B2A20] md:h-[84px] md:w-[84px] md:text-[13px]"
        >
          <Hand className="h-7 w-7 md:h-[34px] md:w-[34px]" aria-hidden="true" />
          Help
        </Link>
      </div>
    </aside>
  );
}
