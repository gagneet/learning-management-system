// @featuretrace:admin-screens — R2-12: a course is published only once it has at least one lesson.
// Layer: domain
// Data flow: requested status + lesson count → publishBlock → PATCH /api/v1/courses/[id] (centre-scoped)
// Related: app/api/v1/courses/[id]/route.ts, app/admin/courses/page.tsx, app/admin/courses/CourseStatusButton.tsx
// Tests: tests/api/admin-screens.test.ts

/** Why this status can't be set, or null. */
export function publishBlock(status: string, lessonCount: number): string | null {
  return status === "PUBLISHED" && lessonCount === 0
    ? "A course needs at least one lesson before it is published. Add a lesson, then publish."
    : null;
}
