"use client";
// @featuretrace:user-guides — GD-3: first-visit tour on the parent's or student's Home: a native <dialog> card points at each stop in turn.
// Layer: frontend
// Data flow: server (role, stops for the band, seen flag, live session) + localStorage + ?tour=1 → offerTour → placeStops → <dialog> · Skip/Finish → POST /api/users/tour (global)
// Related: lib/tours.ts
//          app/api/users/tour/route.ts
//          app/dashboard/student/layout.tsx
//          app/dashboard/parent/page.tsx
//          components/exercises/player/ReadAloudButton.tsx
// Tests: tests/api/guided-tour.test.ts
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { ReadAloudButton } from "@/components/exercises/player/ReadAloudButton";
import { offerTour, placeStops, targetSelectors, tourSeenKey, type TourStop } from "@/lib/tours";

type Look = "plain" | "young" | "teen";
type Placed = ReturnType<typeof placeStops>[number];

const visible = (el: Element) => el.getClientRects().length > 0;

/** The first visible match; a link folded into a closed <details> ("More") points at its summary instead. */
function locate(stop: TourStop): { el: HTMLElement | null; state: "shown" | "hidden" | "missing" } {
  let found = false;
  for (const sel of targetSelectors(stop)) {
    for (const el of document.querySelectorAll<HTMLElement>(sel)) {
      found = true;
      if (visible(el)) return { el, state: "shown" };
      const summary = el.closest("details")?.querySelector<HTMLElement>("summary");
      if (summary && visible(summary)) return { el: summary, state: "shown" };
    }
  }
  return { el: null, state: found ? "hidden" : "missing" };
}

/** Below the target, else above, else beside it; centred (no style) when there is no room or no target. */
function placeCard(el: HTMLElement | null): CSSProperties {
  if (!el) return {};
  const r = el.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(380, vw - 32);
  const left = Math.max(16, Math.min(r.left, vw - width - 16));
  const base: CSSProperties = { position: "fixed", inset: "auto", margin: 0, width };
  if (vh - r.bottom > 260) return { ...base, left, top: r.bottom + 12 };
  if (r.top > 260) return { ...base, left, bottom: vh - r.top + 12 };
  if (r.right + width + 28 < vw) return { ...base, left: r.right + 12, top: 16 };
  return {};
}

const LOOK: Record<Look, { card: string; title: string; text: string; button: string; quiet: string }> = {
  plain: {
    card: "border-line bg-white text-ink dark:border-gray-700 dark:bg-gray-800 dark:text-white",
    title: "text-lg",
    text: "text-[15px] text-ink-2 dark:text-gray-300",
    button: "min-h-11 px-4 text-sm",
    quiet: "text-ink-2 hover:bg-subtle dark:text-gray-300 dark:hover:bg-gray-700",
  },
  young: {
    card: "border-role-student bg-white text-ink dark:bg-gray-800 dark:text-white",
    title: "text-[26px]",
    text: "font-read text-[22px] leading-snug text-ink dark:text-gray-100",
    button: "min-h-14 px-6 text-lg",
    quiet: "text-ink-2 hover:bg-subtle dark:text-gray-300 dark:hover:bg-gray-700",
  },
  teen: {
    card: "border-[#2A313C] bg-[#1A1F27] text-white",
    title: "text-lg",
    text: "text-[15px] text-[#C9CED6]",
    button: "min-h-11 px-4 text-sm",
    quiet: "text-[#C9CED6] hover:bg-[#232933]",
  },
};

export default function GuidedTour({
  role, stops, userId, seen, live, home, look = "plain",
}: {
  role: string;
  stops: TourStop[];
  userId: string;
  /** Server flag (User.accessibilitySettings.tourSeenAt). */
  seen: boolean;
  /** The student is in a LIVE session: never show the tour. */
  live: boolean;
  /** The tour runs on this page only (the role's Home). */
  home: string;
  look?: Look;
}) {
  const pathname = usePathname();
  const ref = useRef<HTMLDialogElement>(null);
  const [placed, setPlaced] = useState<Placed[] | null>(null);
  const [i, setI] = useState(0);
  const [pos, setPos] = useState<CSSProperties>({});

  // Decide once the page is on screen: the stops depend on what the page shows (no child yet → no progress card).
  useEffect(() => {
    if (pathname !== home) return;
    const replay = new URLSearchParams(window.location.search).get("tour") === "1";
    let seenHere = false;
    try {
      seenHere = localStorage.getItem(tourSeenKey(userId)) === "1";
    } catch {
      // storage blocked: the server flag decides
    }
    if (!offerTour({ role, seen: seen || seenHere, live, replay })) return;
    setPlaced(placeStops(stops, (s) => locate(s).state)); // eslint-disable-line react-hooks/set-state-in-effect -- reads the DOM after paint
    setI(0);
  }, [pathname, home, role, seen, live, stops, userId]);

  const finish = useCallback(() => {
    try {
      localStorage.setItem(tourSeenKey(userId), "1");
    } catch {
      // the server flag still records it
    }
    void fetch("/api/users/tour", { method: "POST" }).catch(() => undefined);
    ref.current?.close();
    setPlaced(null);
    const url = new URL(window.location.href);
    if (url.searchParams.has("tour")) {
      url.searchParams.delete("tour");
      window.history.replaceState(null, "", url);
    }
  }, [userId]);

  const current = placed?.[i];

  // Each stop: open the dialog, bring the target into view, ring it, and keep the card beside it.
  useEffect(() => {
    if (!current) return;
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    const el = current.anchored ? locate(current.stop).el : null;
    if (!el) {
      setPos({}); // eslint-disable-line react-hooks/set-state-in-effect -- centred card
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    const before = { outline: el.style.outline, offset: el.style.outlineOffset };
    el.style.outline = "3px solid var(--role-ink, #0E7C86)";
    el.style.outlineOffset = "3px";
    const update = () => setPos(placeCard(el));
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      el.style.outline = before.outline;
      el.style.outlineOffset = before.offset;
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [current]);

  if (!placed || !current) return null;
  const s = LOOK[look];
  const text = look === "young" ? current.stop.young ?? current.stop.text : current.stop.text;
  const last = i === placed.length - 1;
  const primary = "rounded-full bg-[var(--role-ink,#0E7C86)] font-semibold text-white hover:opacity-90";

  return (
    <dialog
      ref={ref}
      aria-labelledby="tour-title"
      aria-describedby="tour-text"
      onCancel={(e) => {
        e.preventDefault(); // Escape: same as Skip tour
        finish();
      }}
      style={pos}
      className={`w-[min(380px,calc(100vw-32px))] rounded-card border-2 p-5 shadow-popover backdrop:bg-black/20 ${s.card}`}
    >
      <p className="font-mono text-xs uppercase tracking-[0.04em] opacity-70">
        Step {i + 1} of {placed.length}
      </p>
      <h2 id="tour-title" className={`mt-1 font-semibold ${s.title}`}>
        {current.stop.title}
      </h2>
      <p id="tour-text" className={`mt-2 ${s.text}`}>
        {text}
      </p>
      {look === "young" && (
        <div className="mt-3">
          <ReadAloudButton text={`${current.stop.title}. ${text}`} label="Read to me" />
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!last && (
          <button key="skip" type="button" onClick={finish} className={`mr-auto rounded-full ${s.button} ${s.quiet}`}>
            Skip tour
          </button>
        )}
        {i > 0 && (
          <button key="back" type="button" onClick={() => setI(i - 1)} className={`rounded-full border border-current ${s.button}`}>
            Back
          </button>
        )}
        <button key="next" type="button" autoFocus onClick={() => (last ? finish() : setI(i + 1))} className={`${primary} ${s.button} ${last ? "ml-auto" : ""}`}>
          {last ? "Finish" : "Next"}
        </button>
      </div>
    </dialog>
  );
}
