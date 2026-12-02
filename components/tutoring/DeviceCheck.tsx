"use client";
// @featuretrace:student-pages — Camera and microphone check before an online lesson: live preview + mic level, nothing recorded or sent.
// Layer: frontend
// Data flow: button → navigator.mediaDevices.getUserMedia (local only) → <video> preview + AnalyserNode level → stopped on Stop/unmount
// Related: components/tutoring/StudentWorkspace.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Mic, CircleCheck, CircleAlert } from "lucide-react";

type CheckState = "idle" | "asking" | "on" | "blocked" | "unsupported";

export default function DeviceCheck() {
  const [state, setState] = useState<CheckState>("idle");
  const [hasCamera, setHasCamera] = useState(false);
  const [hasMic, setHasMic] = useState(false);
  const [level, setLevel] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const frame = useRef<number | null>(null);

  const stop = useCallback((): void => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    void audio.current?.close().catch(() => undefined);
    audio.current = null;
    setLevel(0);
  }, []);

  useEffect(() => stop, [stop]);

  async function start(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      setState("unsupported");
      return;
    }
    setState("asking");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.current = s;
      setHasCamera(s.getVideoTracks().length > 0);
      setHasMic(s.getAudioTracks().length > 0);
      if (video.current) {
        video.current.srcObject = s;
        void video.current.play().catch(() => undefined);
      }
      if (s.getAudioTracks().length > 0 && typeof AudioContext !== "undefined") {
        const ctx = new AudioContext();
        audio.current = ctx;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        ctx.createMediaStreamSource(s).connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteTimeDomainData(data);
          let peak = 0;
          for (const v of data) peak = Math.max(peak, Math.abs(v - 128));
          setLevel(Math.min(100, Math.round((peak / 128) * 160)));
          frame.current = requestAnimationFrame(tick);
        };
        tick();
      }
      setState("on");
    } catch {
      stop();
      setState("blocked");
    }
  }

  const ok = (yes: boolean, what: string) => (
    <span className={`flex items-center gap-1.5 text-sm ${yes ? "text-[#1F5C39] dark:text-green-300" : "text-[#9B2A20] dark:text-red-300"}`}>
      {yes ? <CircleCheck className="h-4 w-4" aria-hidden="true" /> : <CircleAlert className="h-4 w-4" aria-hidden="true" />}
      {what} {yes ? "working" : "not found"}
    </span>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-[#1C2430]">
        <video ref={video} muted playsInline aria-label="Your camera preview" className={`h-full w-full object-cover ${state === "on" ? "" : "hidden"}`} />
        {state !== "on" && (
          <span className="absolute inset-0 flex items-center justify-center gap-3 text-white/80" aria-hidden="true">
            <Camera className="h-6 w-6" />
            <Mic className="h-6 w-6" />
          </span>
        )}
      </div>
      {state === "on" && (
        <>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {ok(hasCamera, "Camera")}
            {ok(hasMic, "Microphone")}
          </div>
          {hasMic && (
            <div className="flex items-center gap-2">
              <span className="text-[13px] text-ink-2 dark:text-gray-300">Say hello:</span>
              <div role="meter" aria-label="Microphone level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level} className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EEF2F1] dark:bg-gray-700">
                <div className="h-full rounded-full bg-role-student" style={{ width: `${level}%` }} />
              </div>
            </div>
          )}
        </>
      )}
      <p role="status" className="text-sm text-ink-2 dark:text-gray-300">
        {state === "asking"
          ? "Your browser will ask to use your camera and microphone."
          : state === "blocked"
            ? "We couldn't use your camera or microphone. Check they're plugged in and allowed, or ask your tutor."
            : state === "unsupported"
              ? "This browser can't check your camera. You can still join."
              : ""}
      </p>
      {state === "on" ? (
        <button
          type="button"
          onClick={() => {
            stop();
            setState("idle");
          }}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-white px-4 text-sm font-medium text-ink hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
        >
          Stop the check
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void start()}
          disabled={state === "asking"}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-medium text-ink hover:border-ink-3 disabled:opacity-60 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
          Check camera and microphone
        </button>
      )}
    </div>
  );
}
