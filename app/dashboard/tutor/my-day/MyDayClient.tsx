"use client";
// @featuretrace:tutor-my-day — Keeps My Day live: re-reads the day every 60 s and loads the lesson marking queue.
// Layer: frontend
// Data flow: initial getTutorMyDayData → GET /api/academic/tutor/my-day (60 s) + GET /api/v1/lesson-marking-queue → MyDayView
// Related: app/dashboard/tutor/my-day/MyDayView.tsx
//          app/dashboard/tutor/my-day/MyDayPage.tsx
//          lib/academic/tutor-actions.ts
import { useEffect, useState } from "react";
import type { getTutorMyDayData } from "@/lib/academic/tutor-actions";
import { PageHeader } from "@/components/ui/PageHeader";
import { MyDayView, type SubmittedLesson } from "./MyDayView";

/** Dates arrive as Date from the server render and as ISO strings from the 60 s refresh; the view reads both. */
type MyDayData = Awaited<ReturnType<typeof getTutorMyDayData>>;

const REFRESH_MS = 60_000;

interface MyDayClientProps {
  initialData: MyDayData | null;
  tutorName: string;
  /** Server render time (ISO), so the first client render matches the server's. */
  renderedAt: string;
}

export function MyDayClient({ initialData, tutorName, renderedAt }: MyDayClientProps) {
  const [data, setData] = useState<MyDayData | null>(initialData);
  const [now, setNow] = useState(() => new Date(renderedAt));
  const [toMark, setToMark] = useState<SubmittedLesson[]>([]);

  useEffect(() => {
    fetch("/api/v1/lesson-marking-queue")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { data?: SubmittedLesson[] } | null) => {
        if (d?.data) setToMark(d.data.slice(0, 5));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/academic/tutor/my-day");
        if (res.ok) setData((await res.json()) as MyDayData);
      } catch (error) {
        console.error("Failed to refresh My Day:", error);
      }
      setNow(new Date());
    }, REFRESH_MS);
    return () => clearInterval(interval);
  }, []);

  if (!data) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="My Day" />
        <p className="text-ink-3 dark:text-gray-400">Your day could not be loaded. This page tries again every minute.</p>
      </div>
    );
  }

  return <MyDayView data={data} toMark={toMark} tutorName={tutorName} now={now} timeZone={data.timeZone} />;
}
