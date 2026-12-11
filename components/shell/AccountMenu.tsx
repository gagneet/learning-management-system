"use client";
// @featuretrace:app-shell — Account button + 260 px popover: profile, settings, theme, reading & accessibility, help, sign out.
// @featuretrace:user-guides — GD-2: Help opens the signed-in role's guide (guideHref).
// Layer: frontend
// Data flow: shell user → AccountMenu → ThemeToggle (ThemeContext) · signOut (next-auth)
// Related: components/shell/SideNav.tsx
//          components/ThemeToggle.tsx
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import { Accessibility, ChevronDown, ChevronsUpDown, CircleHelp, LayoutDashboard, Loader2, LogOut, Settings, SunMoon, User } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { roleHome, roleLabel } from "@/lib/navigation";
import { guideHref } from "@/lib/guides";
import { AWARDS_HREF } from "./nav-items";

export interface ShellUser {
  name: string;
  email: string;
  role: string;
  avatar?: string | null;
  /** Not shown for SUPER_ADMIN, who works across centres. */
  centreName?: string | null;
  /** Students: the centre's rewards switch (lib/gamification-settings.ts). false hides the awards link; default shown. */
  rewards?: boolean;
  /** Students 5–8 (R2-9): enrolled in a course. false hides Courses; unset (older students, staff) shows it. */
  courses?: boolean;
  /** Tutors: the session they are running now (shell nav "Live session"). */
  liveSession?: { href: string; title: string } | null;
  /** Supervisors: the centre's D5 money switch (lib/supervisor-money.ts). */
  supervisorMoney?: boolean;
}

/** The student's awards page; hidden from the shell while the centre's rewards are switched off. */
export { AWARDS_HREF };
export const COURSES_HREF = "/courses";
/** Awards only while rewards are on; Courses only when the student can use it (R2-9). */
export const showsNavItem = (user: Pick<ShellUser, "rewards" | "courses">, href: string): boolean =>
  (user.rewards !== false || href !== AWARDS_HREF) && (user.courses !== false || href !== COURSES_HREF);

export const initials = (name: string): string =>
  name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "?";

const safeAvatar = (src?: string | null) => (src && /^(https?:\/\/|\/[^/])/i.test(src) ? src : null);

export function Avatar({ user, size = 34 }: { user: ShellUser; size?: number }) {
  const src = safeAvatar(user.avatar);
  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--role-ink)] text-[13px] font-semibold text-white"
      style={{ width: size, height: size }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- user-supplied avatar URL; next/image needs a fixed remote host
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        initials(user.name)
      )}
    </span>
  );
}

const item =
  "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-sm text-ink hover:bg-subtle focus-visible:bg-subtle dark:text-gray-100 dark:hover:bg-gray-700";

/** Where the open menu sits. Rail: upwards from the phone's bottom bar (review 3, M-10), to the right of the tablet rail. */
export const MENU_PLACE: Record<"sidebar" | "compact" | "rail", string> = {
  sidebar: "bottom-full left-0 mb-2",
  compact: "right-0 top-full mt-2",
  rail: "bottom-full right-0 mb-3 md:bottom-0 md:right-auto md:left-full md:mb-0 md:ml-3",
};

/**
 * `sidebar`: full-width button with name and role (staff and teen sidebars); opens upwards.
 * `compact`: avatar only (top bars); opens downwards, right-aligned. `rail`: avatar in the young rail; opens upwards on a phone, to the right on a tablet.
 * `home`: "Go to dashboard" as the first item (WEB-9: the public-site header, where the dashboard is not one tap away).
 */
export default function AccountMenu({
  user,
  variant = "compact",
  dark = false,
  home = false,
}: {
  user: ShellUser;
  variant?: "sidebar" | "compact" | "rail";
  dark?: boolean;
  home?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    // Escape closes the menu only (not the phone drawer around it) and puts focus back on the button (AUD-wcag-3, Low 5).
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setOpen(false);
      if (ref.current?.contains(document.activeElement)) button.current?.focus();
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleSignOut = async () => {
    try {
      setSigningOut(true);
      await signOut({ callbackUrl: "/login" });
    } catch (error) {
      console.error("Sign out failed:", error);
      setSigningOut(false);
    }
  };

  const close = () => setOpen(false);
  const place = MENU_PLACE[variant];

  return (
    <div ref={ref} className={`relative ${variant === "sidebar" ? "w-full" : ""}`}>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        className={
          variant === "sidebar"
            ? `flex min-h-[58px] w-full items-center gap-2.5 rounded-lg px-2 py-3 text-left ${dark ? "focus-light text-white hover:bg-[#2A313C]" : "hover:bg-subtle dark:hover:bg-gray-700"}`
            : "flex min-h-11 items-center gap-1.5 rounded-full p-0.5 hover:bg-subtle dark:hover:bg-gray-700"
        }
      >
        <Avatar user={user} size={variant === "rail" ? 52 : variant === "sidebar" ? 34 : 38} />
        {variant === "sidebar" ? (
          <>
            <span className="flex min-w-0 flex-1 flex-col text-[13px] leading-tight">
              <strong className={`truncate font-semibold ${dark ? "text-white" : "text-ink dark:text-white"}`}>{user.name}</strong>
              <span className={`truncate text-xs ${dark ? "text-[#C9CED6]" : "text-ink-3 dark:text-gray-400"}`}>{roleLabel(user.role)}</span>
            </span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
          </>
        ) : (
          <span className="sr-only">{user.name}</span>
        )}
        <span className="sr-only">, account menu</span>
        {variant === "compact" && <ChevronDown className={`h-4 w-4 text-ink-3 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />}
      </button>

      {open && (
        <div className={`absolute ${place} z-50 w-[260px] rounded-[14px] border border-line bg-white p-2 shadow-popover dark:border-gray-700 dark:bg-gray-800`}>
          <div className="mb-1 flex flex-col gap-0.5 border-b border-line-soft px-3 py-2.5 dark:border-gray-700">
            <strong className="truncate text-sm font-semibold text-ink dark:text-white">{user.name}</strong>
            <span className="truncate text-xs text-ink-3 dark:text-gray-400">{user.email}</span>
            {user.centreName && user.role !== "SUPER_ADMIN" && <span className="truncate text-xs text-ink-3 dark:text-gray-400">{user.centreName}</span>}
          </div>
          {home && (
            <Link href={roleHome(user.role)} className={item} onClick={close}>
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Go to dashboard
            </Link>
          )}
          <Link href="/dashboard/profile" className={item} onClick={close}>
            <User className="h-4 w-4" aria-hidden="true" /> My profile
          </Link>
          <Link href="/dashboard/settings" className={item} onClick={close}>
            <Settings className="h-4 w-4" aria-hidden="true" /> Settings
          </Link>
          <div className="flex min-h-11 items-center gap-2.5 px-3 text-sm text-ink dark:text-gray-100">
            <SunMoon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1">Theme</span>
            <ThemeToggle />
          </div>
          <Link href="/dashboard/settings#reading" className={item} onClick={close}>
            <Accessibility className="h-4 w-4" aria-hidden="true" /> Reading &amp; accessibility
          </Link>
          <Link href={guideHref(user.role)} className={item} onClick={close}>
            <CircleHelp className="h-4 w-4" aria-hidden="true" /> Help
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className={`${item} mt-1 border-t border-line-soft text-[#B3261E] disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-red-400`}
          >
            {signingOut ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LogOut className="h-4 w-4" aria-hidden="true" />}
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}
