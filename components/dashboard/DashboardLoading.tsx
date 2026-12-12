// @featuretrace:area-guards — The loading screen of a dashboard area, shown while a page renders on the server (AUD-performance-8).
// Layer: frontend
// Data flow: navigation inside an area → app/dashboard/<area>/loading.tsx (below the area's guarding layout) → this (global)
// Related: app/dashboard/*/loading.tsx, lib/area-guard.ts, tests/api/dashboard-loading.test.ts
const bar = "rounded bg-line-soft dark:bg-gray-800";

/**
 * One status message for screen readers (no aria-busy: on a live region it holds back the announcement, WCAG 4.1.3);
 * the shapes are hidden from them. The skip link keeps its target. The pulse runs only when motion is allowed.
 */
export default function DashboardLoading() {
  return (
    <main id="main-content" data-dashboard-loading="" className="flex-1 scroll-mt-20 px-4 pb-10 pt-7 sm:px-8">
      <div role="status" className="motion-safe:animate-pulse">
        <span className="sr-only">Loading…</span>
        <div aria-hidden="true" className="space-y-6">
          <div className={`h-7 w-56 max-w-full ${bar}`} />
          <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 rounded-card border border-line bg-paper dark:border-gray-700 dark:bg-gray-900" />
            ))}
          </div>
          <div className={`h-4 w-3/4 ${bar}`} />
          <div className={`h-4 w-1/2 ${bar}`} />
        </div>
      </div>
    </main>
  );
}
