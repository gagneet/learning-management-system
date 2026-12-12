"use client";
// @featuretrace:exercise-item-check — Read aloud (Web Speech API): reads only the question, its options and the feedback.
// Layer: frontend
// Data flow: PlayerHeader(readText) → window.speechSynthesis (browser only; hidden where unsupported)
// Related: lib/exercise-player.ts (speechText)
// Tests: tests/api/lesson-player.test.ts, tests/api/wcag-media-motion.test.ts (no aria-pressed: the name already says Stop)
import { useEffect, useState, useSyncExternalStore } from "react";
import { Square, Volume2 } from "lucide-react";

const noop = () => () => {};
const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** `label` names what is read (e.g. "Read the hint to me", R2-8); it is also the button's accessible name. */
export function ReadAloudButton({ text, label = "Read aloud" }: { text: string; label?: string }) {
  const supported = useSyncExternalStore(noop, canSpeak, () => true);
  const [speaking, setSpeaking] = useState(false);

  // Stop when the text changes (next question) or the player unmounts.
  useEffect(() => () => {
    if (canSpeak()) window.speechSynthesis.cancel();
  }, [text]);

  if (!supported) return null;

  function toggle() {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-AU";
    u.rate = 0.95;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(u);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="flex h-11 items-center gap-2 rounded-xl border border-[#E2E8E6] bg-white px-4 text-[15px] text-ink hover:border-[#D9D4CA] dark:border-gray-600 dark:bg-gray-800 dark:text-white"
    >
      {speaking ? <Square aria-hidden className="h-[18px] w-[18px]" /> : <Volume2 aria-hidden className="h-[18px] w-[18px]" />}
      {speaking ? "Stop reading" : label}
    </button>
  );
}
