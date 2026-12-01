'use client';
// @featuretrace:theme-mode — ThemeProvider: loads the saved theme (session or localStorage) and applies it to <html> via applyThemeMode.
// Layer: frontend
// Data flow: ThemeToggle → setThemeMode → applyThemeMode(<html>) + PATCH /api/users/theme + localStorage
// Related: components/ThemeToggle.tsx
//          app/layout.tsx

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useSession } from 'next-auth/react';

export type AgeTierId = 'tier1' | 'tier2' | 'tier3';
export type AccessibilityMode = 'default' | 'dyslexia' | 'focus' | 'calm' | 'high-contrast';
export type ThemeMode = 'LIGHT' | 'GRAY' | 'DARK';

interface ThemeContextValue {
  tier: AgeTierId;
  setTier: (tier: AgeTierId) => void;
  accessibilityMode: AccessibilityMode;
  setAccessibilityMode: (mode: AccessibilityMode) => void;
  fontSize: number;
  setFontSize: (size: number) => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const THEME_MODES: readonly ThemeMode[] = ['LIGHT', 'GRAY', 'DARK'];
export const THEME_STORAGE_KEY = 'themeMode';

/**
 * Put the theme on <html>. Tailwind's `dark:` utilities only apply under the `dark` class
 * (darkMode: 'class'); theme-* classes drive the CSS variables and the Gray overrides in globals.css.
 * app/layout.tsx runs the same logic inline before first paint (no flash).
 */
export function applyThemeMode(root: HTMLElement, mode: ThemeMode): void {
  const name = mode.toLowerCase();
  root.classList.remove('theme-light', 'theme-gray', 'theme-dark');
  root.classList.add(`theme-${name}`);
  root.classList.toggle('dark', mode === 'DARK');
  root.style.colorScheme = mode === 'DARK' ? 'dark' : 'light';
  root.setAttribute('data-theme', name);
}

function rememberTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // storage blocked (private mode): the theme still applies for this page
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { data: session, status, update } = useSession();
  const [tier, setTier] = useState<AgeTierId>('tier3');
  const [accessibilityMode, setAccessibilityMode] = useState<AccessibilityMode>('default');
  const [fontSize, setFontSize] = useState(16);
  const [themeMode, setThemeModeState] = useState<ThemeMode>('LIGHT');

  // Apply data attributes to document for CSS targeting
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-tier', tier);
      document.documentElement.setAttribute('data-mode', accessibilityMode);
      applyThemeMode(document.documentElement, themeMode);
    }
  }, [tier, accessibilityMode, themeMode]);

  // Load theme from user preferences or localStorage. Keyed on the stored preference, not the
  // session object: next-auth hands out a new session on every refetch (window focus, polling),
  // and re-applying then would revert a theme the user just picked before the PATCH lands.
  const serverTheme = session?.user?.themePreference;
  useEffect(() => {
    if (status === "loading") {
      return;
    }

    if (status === "authenticated") {
      if (serverTheme && (THEME_MODES as readonly string[]).includes(serverTheme)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setThemeModeState(serverTheme as ThemeMode);
        rememberTheme(serverTheme as ThemeMode); // so the next page load paints in this theme straight away
      }
    } else {
      // Load from localStorage for non-authenticated users
      let savedTheme: string | null = null;
      try {
        savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      } catch {
        savedTheme = null;
      }
      if (savedTheme && (THEME_MODES as readonly string[]).includes(savedTheme)) {
        setThemeModeState(savedTheme as ThemeMode);
      }
    }
  }, [serverTheme, status]);

  // Load from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedTier = localStorage.getItem('ageTier') as AgeTierId | null;
      const savedMode = localStorage.getItem('accessibilityMode') as AccessibilityMode | null;

      if (savedTier) setTier(savedTier); // eslint-disable-line react-hooks/set-state-in-effect
      if (savedMode) setAccessibilityMode(savedMode);
    }
  }, []);

  // Persist to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('ageTier', tier);
      localStorage.setItem('accessibilityMode', accessibilityMode);
    }
  }, [tier, accessibilityMode]);

  const setThemeMode = async (newTheme: ThemeMode) => {
    if (!THEME_MODES.includes(newTheme)) {
      console.error("Invalid theme:", newTheme);
      return;
    }

    setThemeModeState(newTheme);
    rememberTheme(newTheme);

    if (session?.user) {
      // Persist to database
      try {
        const response = await fetch("/api/users/theme", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ themePreference: newTheme }),
        });

        if (response.ok) {
          // Update session with new theme preference
          await update({
            ...session,
            user: {
              ...session.user,
              themePreference: newTheme,
            },
          });
        } else {
          console.error("Failed to save theme preference");
        }
      } catch (error) {
        console.error("Error saving theme preference:", error);
      }
    }
  };

  return (
    <ThemeContext.Provider value={{
      tier,
      setTier,
      accessibilityMode,
      setAccessibilityMode,
      fontSize,
      setFontSize,
      themeMode,
      setThemeMode,
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    // SAFE FALLBACK: Returns defaults if not wrapped in provider
    console.warn('useTheme called outside ThemeProvider, using defaults');
    return {
      tier: 'tier3' as AgeTierId,
      setTier: () => {},
      accessibilityMode: 'default' as AccessibilityMode,
      setAccessibilityMode: () => {},
      fontSize: 16,
      setFontSize: () => {},
      themeMode: 'LIGHT' as ThemeMode,
      setThemeMode: async () => {},
    };
  }
  return context;
}
