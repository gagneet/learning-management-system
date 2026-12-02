"use client";
// @featuretrace:p7-admin — My profile form (template F): name, language, and — by role and age — about me, avatar URL and date of birth.
// Layer: frontend
// Data flow: page (server: user + rules) → this form → PATCH /api/users/me (enforces the same rules) → session update + refresh
// Related: app/dashboard/profile/page.tsx, app/api/users/me/route.ts, lib/profile-rules.ts
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { FormSection, SaveBar, inputClass, labelClass, primaryButton } from "@/components/templates";
import { SaveStatus, type SaveState } from "@/components/templates/SaveStatus";

export interface ProfileValues {
  name: string;
  bio: string;
  avatar: string;
  /** YYYY-MM-DD or "". */
  dateOfBirth: string;
  languagePreference: string;
}

const LANGUAGES = [
  ["en", "English"],
  ["es", "Spanish"],
  ["fr", "French"],
  ["de", "German"],
] as const;

export default function ProfileForm({
  initial, freeText, ownAvatar, ownBirthDate, birthDateText,
}: {
  initial: ProfileValues;
  /** Name and About me (bio) are editable: staff, parents and students 15+. */
  freeText: boolean;
  /** Avatar URL: everyone but students (they get the initials placeholder). */
  ownAvatar: boolean;
  /** Students' date of birth is set by the centre. */
  ownBirthDate: boolean;
  birthDateText: string;
}) {
  const router = useRouter();
  const { update } = useSession();
  const [v, setV] = useState<ProfileValues>(initial);
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });
  const set = (k: keyof ProfileValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV((x) => ({ ...x, [k]: e.target.value }));

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    const body: Partial<ProfileValues> = { languagePreference: v.languagePreference };
    if (freeText) {
      body.name = v.name;
      body.bio = v.bio;
    }
    if (ownAvatar) body.avatar = v.avatar;
    if (ownBirthDate) body.dateOfBirth = v.dateOfBirth;
    try {
      const res = await fetch("/api/users/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setStatus({ kind: "error", message: json.error ?? "Could not save your profile" });
        return;
      }
      setStatus({ kind: "saved", message: "Profile saved." });
      await update();
      router.refresh();
    } catch {
      setStatus({ kind: "error", message: "Could not reach the server. Try again." });
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <FormSection title="About you">
        {freeText ? (
          <label className={labelClass}>
            Name
            <input type="text" required value={v.name} onChange={set("name")} className={`${inputClass} mt-1`} autoComplete="name" />
          </label>
        ) : (
          <div>
            <p className={labelClass}>Name</p>
            <p className="mt-1 text-sm text-ink dark:text-white">{v.name}</p>
          </div>
        )}
        {freeText && (
          <label className={labelClass}>
            About me
            <textarea value={v.bio} onChange={set("bio")} rows={4} maxLength={1000} className={`${inputClass} mt-1`} />
          </label>
        )}
        {ownAvatar && (
          <label className={labelClass}>
            Photo URL
            <input type="url" value={v.avatar} onChange={set("avatar")} className={`${inputClass} mt-1`} placeholder="https://…" aria-describedby="avatar-help" />
            <span id="avatar-help" className="mt-1 block text-xs font-normal text-ink-3 dark:text-gray-400">
              A web address (https://) of a square picture. Leave empty to show your initials.
            </span>
          </label>
        )}
        {ownBirthDate ? (
          <label className={labelClass}>
            Date of birth
            <input type="date" value={v.dateOfBirth} onChange={set("dateOfBirth")} className={`${inputClass} mt-1`} autoComplete="bday" />
          </label>
        ) : (
          <div>
            <p className={labelClass}>Date of birth</p>
            <p className="mt-1 text-sm text-ink dark:text-white">{birthDateText}</p>
            <p className="mt-0.5 text-xs text-ink-3 dark:text-gray-400">Your centre keeps this up to date.</p>
          </div>
        )}
        <label className={labelClass}>
          Language
          <select value={v.languagePreference} onChange={set("languagePreference")} className={`${inputClass} mt-1`}>
            {LANGUAGES.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </FormSection>
      <SaveBar status={<SaveStatus state={status} />}>
        <button type="submit" disabled={status.kind === "saving"} className={primaryButton}>
          {status.kind === "saving" ? "Saving…" : "Save profile"}
        </button>
      </SaveBar>
    </form>
  );
}
