// @featuretrace:wayfinding — Signed-in page frame: the one header (with wayfinding), the page, the footer.
// Layer: frontend
// Data flow: auth() session → Header user → Wayfinding; NavigationProvider wraps pages so <PageCrumb> can name records (global)
// Related: components/Header.tsx
//          app/dashboard/layout.tsx
//          app/admin/layout.tsx
import type { ReactNode } from "react";
import { auth } from "@/lib/auth";
import Header from "@/components/Header";
import { Footer } from "@/components/Footer";
import { NavigationProvider } from "./NavigationProvider";

export default async function AppShell({ children }: { children: ReactNode }) {
  const session = await auth();
  const u = session?.user;
  return (
    <NavigationProvider>
      <div className="flex min-h-screen flex-col">
        <Header user={u ? { name: u.name ?? "", email: u.email ?? "", role: u.role, centreName: u.centerName } : undefined} />
        <div className="flex-1">{children}</div>
        <Footer variant="app" />
      </div>
    </NavigationProvider>
  );
}
