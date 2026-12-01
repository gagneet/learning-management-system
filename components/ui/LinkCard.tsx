// @featuretrace:ui-card — A card that is one link: the whole card is the target, with a visible focus ring.
// Layer: frontend
// Related: app/dashboard/tutor/my-day/MyDayClient.tsx, app/dashboard/student/help/StudentHelpClient.tsx
// ponytail: only the LinkCard part of UX-1; Card/StatTile and the stretched-link variant land with UX-1.
import Link from "next/link";
import type { ComponentProps } from "react";

export default function LinkCard({ className = "", ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className={`block min-h-11 rounded-xl border p-4 transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-500 ${className}`}
    />
  );
}
