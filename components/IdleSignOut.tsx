"use client";
// @featuretrace:idle-signout — D6: on a staff-marked centre device, an idle student is warned, then signed out.
// Layer: frontend
// Data flow: centre_device cookie + LIVE enrollment (student layout, server) → idle/warn times → alertdialog → signOut
// Related: app/dashboard/student/layout.tsx, components/CentreDeviceToggle.tsx, tests/young-band.spec.ts
// WCAG 2.2.1: warned first; one tap ("I'm here") extends, unlimited times. Work is saved server-side, so nothing is lost.
import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";

const EVENTS = ["pointerdown", "keydown", "touchstart", "wheel"] as const;

export default function IdleSignOut({ idleMs, warnMs, name }: { idleMs: number; warnMs: number; name: string }) {
  const last = useRef(0);
  const [left, setLeft] = useState<number | null>(null);
  const warning = left !== null;
  const button = useRef<HTMLButtonElement>(null);
  const warningRef = useRef(false);

  useEffect(() => {
    last.current = Date.now();
    const bump = () => {
      if (!warningRef.current) last.current = Date.now();
    };
    for (const e of EVENTS) window.addEventListener(e, bump, { passive: true });
    const tick = setInterval(() => {
      const idle = Date.now() - last.current;
      if (idle >= idleMs + warnMs) {
        clearInterval(tick);
        void signOut({ callbackUrl: "/login" });
      } else setLeft(idle >= idleMs ? idleMs + warnMs - idle : null);
    }, 1000);
    return () => {
      for (const e of EVENTS) window.removeEventListener(e, bump);
      clearInterval(tick);
    };
  }, [idleMs, warnMs]);

  useEffect(() => {
    warningRef.current = warning;
    if (warning) button.current?.focus();
  }, [warning]);

  if (!warning) return null;
  const first = name.split(" ")[0] || "there";
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/80 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="idle-title"
        aria-describedby="idle-desc"
        className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl dark:bg-gray-800"
      >
        <h2 id="idle-title" className="text-2xl font-bold text-gray-900 dark:text-white">Are you still there, {first}?</h2>
        <p id="idle-desc" className="mt-3 text-lg text-gray-800 dark:text-gray-100">
          Your work is saved. Signing out in {Math.ceil(left / 1000)} seconds.
        </p>
        <button
          ref={button}
          type="button"
          data-primary
          onClick={() => {
            last.current = Date.now();
            setLeft(null);
          }}
          className="mt-6 inline-flex min-h-16 w-full items-center justify-center rounded-xl bg-blue-700 px-6 text-xl font-semibold text-white hover:bg-blue-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
        >
          I&apos;m here
        </button>
      </div>
    </div>
  );
}
