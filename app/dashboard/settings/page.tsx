"use client";
// @featuretrace:p7-admin — Settings (template F): theme, reading mode (easy-read font / calm via data-mode), read aloud, this device.
// Layer: frontend
// Data flow: choice → ThemeContext.setThemeMode (<html> class + PATCH /api/users/theme) · setAccessibilityMode (<html data-mode> + localStorage)
// Related: contexts/ThemeContext.tsx, app/globals.css ([data-mode]), components/shell/AccountMenu.tsx (links to #reading),
//          components/settings/ChoiceGroup.tsx, components/CentreDeviceToggle.tsx, app/dashboard/profile/page.tsx (name and details)
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Moon, Sun, CloudSun } from "lucide-react";
import { useTheme, type AccessibilityMode, type ThemeMode } from "@/contexts/ThemeContext";
import CentreDeviceToggle from "@/components/CentreDeviceToggle";
import { ReadAloudButton } from "@/components/exercises/player/ReadAloudButton";
import { ChoiceGroup, type Choice } from "@/components/settings/ChoiceGroup";
import { FormPage, FormSection } from "@/components/templates";
import { textLink } from "@/components/list/ListToolbar";

const THEMES: Choice<ThemeMode>[] = [
  { value: "LIGHT", label: "Light", hint: "Warm white pages", icon: <Sun className="h-4 w-4" /> },
  { value: "GRAY", label: "Gray", hint: "Softer, less glare", icon: <CloudSun className="h-4 w-4" /> },
  { value: "DARK", label: "Dark", hint: "Light text on dark", icon: <Moon className="h-4 w-4" /> },
];

type ReadingMode = Extract<AccessibilityMode, "default" | "dyslexia" | "calm">;
const READING: Choice<ReadingMode>[] = [
  { value: "default", label: "Standard", hint: "The usual fonts and colours" },
  { value: "dyslexia", label: "Easy-read font", hint: "Atkinson font, wider spacing, cream page" },
  { value: "calm", label: "Calm", hint: "Softer colours, no movement" },
];
const SAMPLE = "This is how read aloud sounds. Look for the Read aloud button on questions and lessons.";

export default function SettingsPage() {
  const { data: session } = useSession();
  const { themeMode, setThemeMode, accessibilityMode, setAccessibilityMode } = useTheme();
  const role = session?.user?.role;
  const reading: ReadingMode = READING.some((r) => r.value === accessibilityMode) ? (accessibilityMode as ReadingMode) : "default";

  return (
    <FormPage
      audience={role === "STUDENT" ? "student" : "staff"}
      title="Settings"
      description="These apply straight away. Your theme follows you to any device; the reading mode is kept on this device."
    >
      <FormSection as="section" id="appearance" title="Appearance">
        <ChoiceGroup name="theme" legend="Theme" choices={THEMES} value={themeMode} onChange={(v) => void setThemeMode(v)} />
      </FormSection>

      <FormSection as="section" id="reading" title="Reading & accessibility" description="Make text easier to read, or turn motion and strong colour down.">
        <ChoiceGroup name="reading-mode" legend="Reading mode" choices={READING} value={reading} onChange={setAccessibilityMode} />
        <div className="flex flex-col gap-2 border-t border-line-soft pt-4 dark:border-gray-700">
          <p className="text-sm font-medium text-ink dark:text-white">Read aloud</p>
          <p className="text-[13px] text-ink-2 dark:text-gray-300">
            Questions, lessons and the 5–8 home have a Read aloud button that uses this device&apos;s own voice. Nothing is recorded or sent anywhere.
          </p>
          <ReadAloudButton text={SAMPLE} />
        </div>
      </FormSection>

      {role && !["STUDENT", "PARENT"].includes(role) && (
        <FormSection as="section" id="device" title="This device">
          <CentreDeviceToggle />
        </FormSection>
      )}

      <FormSection as="section" id="account" title="Your details">
        <p className="text-[13px] text-ink-2 dark:text-gray-300">
          Your name, date of birth and language are on your profile.{" "}
          <Link href="/dashboard/profile" className={textLink}>
            Open My profile
          </Link>
        </p>
      </FormSection>
    </FormPage>
  );
}
