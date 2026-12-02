"use client";
// @featuretrace:idle-signout — Staff mark the device in their hand as a shared centre device (D6). Home devices never get idle sign-out.
// Layer: frontend
// Data flow: staff tap → centre_device cookie (1 year) → read by the student layout on the server
// Related: components/IdleSignOut.tsx, app/dashboard/student/layout.tsx
// Not a security boundary: the cookie only adds a sign-out, so a student clearing it gains nothing a home device lacks.
import { useEffect, useState } from "react";
import { CENTRE_DEVICE_COOKIE } from "@/lib/centre-device";

/** `bare`: no card chrome, for embedding in another panel (the login page). The settings page keeps the card. */
export default function CentreDeviceToggle({ bare = false }: { bare?: boolean } = {}) {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    setOn(document.cookie.split("; ").includes(`${CENTRE_DEVICE_COOKIE}=1`)); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);
  const set = (v: boolean) => {
    document.cookie = `${CENTRE_DEVICE_COOKIE}=${v ? "1" : ""}; path=/; max-age=${v ? 31536000 : 0}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
    setOn(v);
  };
  if (on === null) return null;
  return (
    <section
      aria-labelledby="device-title"
      className={bare ? "" : "mt-6 rounded-card border border-line bg-white p-6 dark:border-gray-700 dark:bg-gray-800"}
    >
      <h2 id="device-title" className={`${bare ? "text-[15px]" : "text-lg"} font-semibold text-ink dark:text-white`}>This device</h2>
      <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">
        {on
          ? "This is a shared centre device. Students who leave it idle are signed out (4 min, or 12 min in a live session)."
          : "Mark shared tablets and computers at the centre so students who walk away are signed out."}
      </p>
      <button
        type="button"
        aria-pressed={on}
        onClick={() => set(!on)}
        className="mt-3 inline-flex min-h-11 items-center rounded-[10px] border border-line-hover bg-white px-4 text-sm font-medium text-ink hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:hover:border-gray-400"
      >
        {on ? "Stop treating as a centre device" : "Mark as a centre device"}
      </button>
    </section>
  );
}
