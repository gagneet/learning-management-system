"use client";
// @featuretrace:student-home — "Read to me" (ages 5–8): reads the page's words aloud with the browser's own speech (Web Speech API).
// Layer: frontend
// Data flow: text prop → speechSynthesis.speak (no network, nothing stored); hidden where the browser has no speech
// Related: components/student-home/YoungHome.tsx
// Tests: tests/api/wcag-media-motion.test.ts (no aria-pressed; cancels on unmount)
import { useEffect, useState, useSyncExternalStore } from "react";
import { Square, Volume2 } from "lucide-react";

const noop = () => () => {};
const hasSpeech = () => typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

export default function ReadAloudButton({ text }: { text: string }) {
  // Server and first paint: hidden (no speech there); shown once the browser says it can speak.
  const supported = useSyncExternalStore(noop, hasSpeech, () => false);
  const [speaking, setSpeaking] = useState(false);
  // Leaving the page stops the speech (AUD-wcag-6); a new text does too.
  useEffect(() => () => {
    if (hasSpeech()) window.speechSynthesis.cancel();
  }, [text]);
  if (!supported) return null;

  const toggle = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-AU";
    u.rate = 0.9;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(u);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="inline-flex h-[72px] shrink-0 items-center gap-3 rounded-full border-[3px] border-role-student bg-white px-7 text-[22px] font-semibold text-[#0E6E78] transition-colors duration-150 hover:bg-[#E1F2F1] dark:border-teal-400 dark:bg-gray-800 dark:text-teal-200 dark:hover:bg-gray-700"
    >
      {speaking ? <Square className="h-[30px] w-[30px]" aria-hidden="true" /> : <Volume2 className="h-[30px] w-[30px]" aria-hidden="true" />}
      {speaking ? "Stop reading" : "Read to me"}
    </button>
  );
}
