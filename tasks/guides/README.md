# Guides: user guides, guided tours and explainer videos (planned 2026-12-10)

Goal: every role can learn the app without a person beside them. Written guides per role, a first-visit guided tour in
the app for parents and students, screenshots that match the live screens, and two short animated explainer videos (one
for children, one for parents).

Featuretrace tag: `user-guides` (new, for GD-2 and GD-3).

| Slice | What | Kind | Depends on | Status |
|---|---|---|---|---|
| GD-1 | Role guides in `docs/user-guides/roles/` (student, parent, tutor, assessor, supervisor, centre admin, finance admin, super admin) and written tours for parents and students | Docs | — | Done (2.2.1) |
| [GD-2](../archive/guides/GD-2-help-in-app.md) | The guides inside the app: **Help** in the user menu opens the guide for your role | UI | GD-1 | Done (2.3.0, PR #153) |
| [GD-3](../archive/guides/GD-3-guided-tour.md) | In-app guided tour for parents and students, from the tour files' stops | UI | GD-1 | Done (2.3.0, PR #159) |
| [GD-4](GD-4-screenshots.md) | Screenshots in the guides, taken by Playwright on a throwaway database | Docs / test | OPS-3 | Todo |
| [GD-5](../archive/guides/GD-5-explainer-videos.md) ([storylines](../archive/guides/GD-5-storylines.md)) | Two animated explainer videos: "Learning with AetherLearn" (children) and "Your child's tutoring, at a glance" (parents) | Media | GD-1 | Done (storyline A) |

Rules: guides use the exact on-screen labels (from `lib/navigation.ts`, the pages and `lib/curriculum/terms.ts`); when a
screen's wording changes, the guide changes in the same PR. Australian English; short plain sentences.
