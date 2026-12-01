"use client";
// @featuretrace:wayfinding — Holds record names pages supply (<PageCrumb>) so the header trail can show them.
// Layer: frontend
// Data flow: <PageCrumb label> → setName(href, label) → names → Wayfinding → crumbsFor (global)
// Related: components/navigation/PageCrumb.tsx
//          components/navigation/Wayfinding.tsx
//          app/dashboard/layout.tsx
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

interface NavigationNames {
  names: Record<string, string>;
  setName: (href: string, label: string | null) => void;
}

const NavigationContext = createContext<NavigationNames>({ names: {}, setName: () => undefined });

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [names, setNames] = useState<Record<string, string>>({});
  const setName = useCallback((href: string, label: string | null) => {
    setNames((prev) => {
      if ((prev[href] ?? null) === label) return prev;
      const next = { ...prev };
      if (label === null) delete next[href];
      else next[href] = label;
      return next;
    });
  }, []);
  const value = useMemo(() => ({ names, setName }), [names, setName]);
  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

export const useNavigationNames = (): NavigationNames => useContext(NavigationContext);
