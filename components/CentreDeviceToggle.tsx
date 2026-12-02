"use client";
// @featuretrace:idle-signout — Staff mark the device in their hand as a shared centre device (D6). Home devices never get idle sign-out.
// Layer: frontend
// Data flow: staff tap → centre_device cookie (1 year) → read by the student layout on the server
// Related: components/IdleSignOut.tsx, app/dashboard/student/layout.tsx, app/dashboard/settings/page.tsx, app/admin/settings/page.tsx
// Not a security boundary: the cookie only adds a sign-out, so a student clearing it gains nothing a home device lacks.
// Renders the words and the toggle only; the page puts it in a FormSection ("This device" / "Devices").
import { useEffect, useState } from "react";
import { CENTRE_DEVICE_COOKIE } from "@/lib/centre-device";
import { secondaryButton } from "@/components/templates";

/** `bare` is accepted for callers written before the toggle became section-less; it always renders bare now. */
export default function CentreDeviceToggle(_props: { bare?: boolean } = {}) {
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
    <div className="flex flex-col items-start gap-3">
      <p className="text-sm text-ink-2 dark:text-gray-300">
        {on
          ? "This is a shared centre device. Students who leave it idle are signed out (4 min, or 12 min in a live session)."
          : "Mark shared tablets and computers at the centre so students who walk away are signed out."}
      </p>
      <button type="button" aria-pressed={on} onClick={() => set(!on)} className={secondaryButton}>
        {on ? "Stop treating as a centre device" : "Mark as a centre device"}
      </button>
    </div>
  );
}
