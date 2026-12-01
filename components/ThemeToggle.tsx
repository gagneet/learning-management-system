"use client";
// @featuretrace:theme-mode — Light / Gray / Dark buttons (aria-pressed) that call setThemeMode.
// Layer: frontend
// Data flow: click → ThemeContext.setThemeMode
// Related: contexts/ThemeContext.tsx
//          tests/theme.spec.ts

/**
 * Theme Toggle Component
 * 
 * Provides a slider to switch between LIGHT, GRAY, and DARK themes
 */

import React from "react";
import { useTheme, ThemeMode } from "@/contexts/ThemeContext";

export default function ThemeToggle() {
  const { themeMode, setThemeMode } = useTheme();

  const themes: { value: ThemeMode; label: string; icon: string }[] = [
    { value: "LIGHT", label: "Light", icon: "☀️" },
    { value: "GRAY", label: "Gray", icon: "🌥️" },
    { value: "DARK", label: "Dark", icon: "🌙" },
  ];

  const currentIndex = themes.findIndex((t) => t.value === themeMode);

  const handleThemeChange = async (newIndex: number) => {
    if (newIndex >= 0 && newIndex < themes.length) {
      await setThemeMode(themes[newIndex].value);
    }
  };

  return (
    <div className="relative inline-flex items-center">
      {/* Slider Container */}
      <div role="group" aria-label="Colour theme" className="relative bg-gray-200 dark:bg-gray-700 rounded-full p-1 flex items-center gap-1">
        {themes.map((theme, index) => (
          <button
            key={theme.value}
            type="button"
            aria-pressed={themeMode === theme.value}
            onClick={() => handleThemeChange(index)}
            className={`relative z-10 flex items-center gap-2 px-2.5 py-1.5 2xl:px-4 2xl:py-2 rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-800 ${
              themeMode === theme.value
                ? "text-white"
                : "text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
            }`}
            aria-label={`${theme.label} theme`}
            title={`${theme.label} theme`}
          >
            <span className="text-base 2xl:text-lg" aria-hidden="true">{theme.icon}</span>
            <span className="text-sm font-medium hidden 2xl:inline">{theme.label}</span>
          </button>
        ))}
        
        {/* Sliding Background */}
        <div
          aria-hidden="true"
          className="absolute top-1 left-1 h-[calc(100%-8px)] rounded-full transition-all duration-300 ease-in-out bg-gradient-to-r shadow-lg"
          style={{
            width: `calc(33.333% - 4px)`,
            transform: `translateX(calc(${currentIndex * 100}% + ${currentIndex * 4}px))`,
            background:
              themeMode === "LIGHT"
                ? "linear-gradient(135deg, #fbbf24, #f59e0b)"
                : themeMode === "GRAY"
                ? "linear-gradient(135deg, #9ca3af, #6b7280)"
                : "linear-gradient(135deg, #4f46e5, #7c3aed)",
          }}
        />
      </div>
    </div>
  );
}
