"use client";
// @featuretrace:wayfinding — WEB-9: a public-site call to action that becomes "Go to dashboard" for a signed-in visitor.
// Layer: frontend
// Data flow: useSession → signed out: children (Book a demo) · signed in: roleHome link · loading or signed out: children; MarketingSession supplies the session on the server (global)
// Related: components/Header.tsx, components/marketing/DemoBand.tsx, components/marketing/HomeContent.tsx
import Link from "next/link";
import type { ReactNode } from "react";
import { useSession } from "next-auth/react";
import { roleHome } from "@/lib/navigation";

/**
 * Signed out: `children`. Signed in: "Go to dashboard" styled with `className`.
 * The public pages get the session from the server (MarketingSession), so the first HTML is already right.
 */
export function DashboardOr({ className, children }: { className: string; children: ReactNode }) {
  const { data, status } = useSession();
  if (status === "authenticated") {
    return (
      <Link href={roleHome(data?.user?.role)} className={className}>
        Go to dashboard
      </Link>
    );
  }
  return <>{children}</>;
}
