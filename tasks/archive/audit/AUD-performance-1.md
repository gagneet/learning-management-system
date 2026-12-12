# AUD-performance-1: keep the Skill Map data out of client bundles (P-M1)

Status: Done (2.9.0, PR #220)

## Goal
The live console, the student session page and the student help page stop shipping the whole curriculum
(`ALL_STEPS`, `PLATFORM_PLANS`, bands) to the browser.

## Finding (verified against master 9714bab)
- `components/tutoring/TutorConsole.tsx` imported `currentPlanItem` from `lib/tutoring/workspace.ts`, which imports
  `lessonPlanOf` from `lib/curriculum/lesson-plan.ts` → `./index` (`ALL_STEPS`), `./plans` and `./bands`.
- Two more client chains the report did not name, same root: `components/tutoring/StudentWorkspace.tsx` and
  `app/dashboard/student/help/StudentHelpClient.tsx` → `lib/student-pages.ts` → `lib/student-home.ts` →
  `lib/tutoring/workspace.ts` (also for `currentPlanItem`).
- `components/marketing/TryAQuestion.tsx` reaches `lib/curriculum/index.ts` only through a `"use server"` action, so it
  is not bundled.

## Scope
- New `lib/tutoring/plan-item.ts`: `currentPlanItem`, with only a type import. Every caller imports it from there;
  `workspace.ts` keeps `lessonPlanOf` and stays server-only.
- `tests/api/client-boundary.test.ts`: a second walk over every `"use client"` file fails if it reaches
  `lib/curriculum/{index,maths,english,english-practice,bands,ac9}.ts`, `ac9-content.json` or `lib/curriculum/plans/*`.

## Tests
- Neg: `plan-item.ts` imports nothing but Prisma types; no client file reaches the curriculum data (was red for the
  three files above).
- Pos: `currentPlanItem` tests re-pointed and unchanged.
- Edge: an empty plan, and an all-done plan, give null; the caller's array is not reordered.

## Measured (`npm run build`, page client chunks from the client-reference manifest)
| Page | Before raw / gzip | After raw / gzip |
|---|---|---|
| `/dashboard/tutor/sessions/[id]/live` | 704 / 216 KB | 210 / 64 KB |
| `/dashboard/student/session/[sessionId]` | 690 / 215 KB | 195 / 62 KB |
| `/dashboard/student/help` | 675 / 210 KB | 180 / 58 KB |
| `/dashboard/tutor` (control) | 175 / 55 KB | 175 / 55 KB |
