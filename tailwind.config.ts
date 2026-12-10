import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";
import { tokens, ROLE_TINTS, NEED_STATES, NOTICE_TONES } from "./lib/design/tokens";

/**
 * WCAG 2.2 AA (1.4.3): Tailwind's green/yellow/orange/amber 600 fail 4.5:1 with white text and as text on white.
 * Shift those shades one step darker app-wide (600 → stock 700, 700 → stock 800) so every
 * `bg-*-600 text-white` button and `text-*-600` label passes without touching each page.
 */
const aa = (c: Record<string, string>) => ({ ...c, 600: c[700], 700: c[800] });

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: 'class',
  // Hover styles only where a real pointer can hover, so a tap never leaves a card stuck "hovered" (UX-1).
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        green: aa(colors.green),
        yellow: aa(colors.yellow),
        orange: aa(colors.orange),
        amber: aa(colors.amber),
        // AetherLearn redesign tokens (design_handoff_aetherlearn/README.md §Design tokens; lib/design/tokens.ts)
        paper: tokens.paper,
        surface: tokens.surface,
        subtle: tokens.subtle,
        line: { DEFAULT: tokens.line, soft: tokens.lineSoft, hover: tokens.lineHover },
        ink: { DEFAULT: tokens.ink, 2: tokens.ink2, 3: tokens.ink3 },
        mute: tokens.mute,
        owl: tokens.owl,
        role: {
          student: ROLE_TINTS.STUDENT.bar,
          tutor: ROLE_TINTS.TEACHER.bar,
          assessor: ROLE_TINTS.ASSESSOR.bar,
          parent: ROLE_TINTS.PARENT.bar,
          supervisor: ROLE_TINTS.CENTER_SUPERVISOR.bar,
          finance: ROLE_TINTS.FINANCE_ADMIN.bar,
          admin: ROLE_TINTS.CENTER_ADMIN.bar,
          super: ROLE_TINTS.SUPER_ADMIN.bar,
        },
        need: {
          help: NEED_STATES.help.solid,
          idle: NEED_STATES.idle.solid,
          stuck: NEED_STATES.stuck.solid,
          ok: NEED_STATES.on_track.solid,
          done: NEED_STATES.done.solid,
        },
        // NOT-3: bg-notice-danger-tint, border-notice-danger-line, text-notice-danger-ink, … (Banner, FormMessage)
        notice: NOTICE_TONES,
        // Keep existing
        background: "var(--background)",
        foreground: "var(--foreground)",

        // AetherLearn Design System
        primary: {
          DEFAULT: '#0D7377',
          light: '#14919B',
          dark: '#085558',
          50: '#f0f9fa',
          100: '#d9f1f3',
          200: '#b3e3e7',
          300: '#8cd5db',
          400: '#66c7cf',
          500: '#40b9c3',
          600: '#0D7377',
          700: '#0a5c5f',
          800: '#074547',
          900: '#042e2f',
        },
        accent: {
          warm: '#F59E0B',
          coral: '#EF6461',
        },
        success: {
          DEFAULT: '#059669',
          light: '#10b981',
          dark: '#047857',
        },
        warning: {
          DEFAULT: '#D97706',
          light: '#f59e0b',
          dark: '#b45309',
        },
        error: {
          DEFAULT: '#DC2626',
          light: '#ef4444',
          dark: '#b91c1c',
        },
        neutral: {
          dark: '#1E293B',
          medium: '#64748B',
          light: '#F1F5F9',
        },
      },
      fontFamily: {
        sans: ['var(--font-lexend)', 'Arial', 'Helvetica', 'sans-serif'],
        lexend: ['var(--font-lexend)', 'sans-serif'],
        inter: ['var(--font-inter)', 'sans-serif'],
        dyslexia: ['var(--font-atkinson)', 'sans-serif'],
        // Anything a student reads: questions, feedback, tutor notes, help messages.
        read: ['var(--font-atkinson)', 'sans-serif'],
        // Times, counts, axis labels, eyebrows (11–13 px).
        mono: ['var(--font-jetbrains)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        // Tier 1 (Ages 5-8)
        'tier1-body': ['20px', { lineHeight: '1.75' }],
        'tier1-heading': ['32px', { lineHeight: '1.3' }],
        // Tier 2 (Ages 9-13)
        'tier2-body': ['18px', { lineHeight: '1.6' }],
        'tier2-heading': ['28px', { lineHeight: '1.3' }],
        // Tier 3 (Ages 14+)
        'tier3-body': ['16px', { lineHeight: '1.5' }],
        'tier3-heading': ['24px', { lineHeight: '1.3' }],
      },
      spacing: {
        'tier1': '48px',
        'tier2': '40px',
        'tier3': '32px',
      },
      borderRadius: {
        'tier1': '16px',
        'tier2': '12px',
        'tier3': '8px',
        card: '16px',
        'card-student': '20px',
        'card-young': '32px',
      },
      boxShadow: {
        popover: '0 12px 32px rgba(0,0,0,.12)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-in',
        'slide-up': 'slideUp 0.3s ease-out',
        'bounce-subtle': 'bounceSubtle 0.5s ease',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        bounceSubtle: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
