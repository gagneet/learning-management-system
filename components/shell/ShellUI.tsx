"use client";
// @featuretrace:app-shell — Shared client state for the shell: is the phone nav drawer open.
// Layer: frontend
// Related: components/shell/SideNav.tsx
//          components/shell/TopBar.tsx
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

interface ShellUI {
  navOpen: boolean;
  setNavOpen: (open: boolean) => void;
}

const Ctx = createContext<ShellUI>({ navOpen: false, setNavOpen: () => undefined });

export function ShellUIProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // The drawer is open on the page it was opened on; navigating anywhere closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const navOpen = openOn === pathname;
  const value = useMemo(() => ({ navOpen, setNavOpen: (open: boolean) => setOpenOn(open ? pathname : null) }), [navOpen, pathname]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useShellUI = (): ShellUI => useContext(Ctx);
