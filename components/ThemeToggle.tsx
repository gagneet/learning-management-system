"use client";
// @featuretrace:theme-mode — Light / Gray / Dark buttons (aria-pressed) that call setThemeMode.
// Layer: frontend
// Data flow: click → ThemeContext.setThemeMode
// Related: contexts/ThemeContext.tsx
//          tests/theme.spec.ts

/**
 * Theme Toggle Component
 * 
 * Light / Gray / Dark as a segmented control (lives in the account menu).
 */

import { useTheme, ThemeMode } from "@/contexts/ThemeContext";

export default function ThemeToggle() {
  const { themeMode, setThemeMode } = useTheme();

  const themes: { value: ThemeMode; label: string }[] = [
    { value: "LIGHT", label: "Light" },
    { value: "GRAY", label: "Gray" },
    { value: "DARK", label: "Dark" },
  ];

  // Segmented control (redesign): #F3F1EC track, the chosen theme on a white chip.
  return (
    <div role="group" aria-label="Colour theme" className="inline-flex gap-0.5 rounded-lg bg-subtle p-0.5 text-xs dark:bg-gray-700">
      {themes.map((theme) => {
        const on = themeMode === theme.value;
        return (
          <button
            key={theme.value}
            type="button"
            aria-pressed={on}
            onClick={() => void setThemeMode(theme.value)}
            aria-label={`${theme.label} theme`}
            title={`${theme.label} theme`}
            className={`rounded-md px-2 py-1 font-medium transition-colors duration-150 ease-out ${
              on ? "bg-white text-ink shadow-sm dark:bg-gray-900 dark:text-white" : "text-ink-2 hover:text-ink dark:text-gray-300 dark:hover:text-white"
            }`}
          >
            {theme.label}
          </button>
        );
      })}
    </div>
  );
}
