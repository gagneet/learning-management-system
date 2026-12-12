// @featuretrace:wayfinding — AUD-performance-8 (P-M8): a light placeholder while a dashboard page renders on the server.
// Layer: frontend
// Data flow: navigation under app/dashboard → this Suspense fallback (inside the dashboard layout's shell) → the page (global)
// Related: app/dashboard/layout.tsx, app/dashboard/error.tsx
// Tests: tests/api/dashboard-loading.test.ts
const bar = "rounded bg-line-soft dark:bg-gray-800";

/** One status for screen readers; the shapes are hidden from them. The pulse stops under reduced motion. */
export default function DashboardLoading() {
  return (
    <main id="main-content" className="flex-1 scroll-mt-20 px-4 pb-10 pt-7 sm:px-8">
      <div role="status" aria-busy="true" className="motion-safe:animate-pulse">
        <span className="sr-only">Loading…</span>
        <div aria-hidden="true" className="space-y-6">
          <div className={`h-7 w-56 ${bar}`} />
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
