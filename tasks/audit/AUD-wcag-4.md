# AUD-wcag-4: Contrast: chart labels, the young band's Help and Back (wcag M4, M8, Low 1, Low 3)

Status: In review: PR #TBD

## Goal
Text meets 4.5:1 (WCAG 1.4.3) in Light, Gray and Dark on the chart labels, the 5–8 Help and Back buttons, the assessor
queue's selected row and the exercise player's "incorrect" answer letter. Colours come from `lib/design/tokens.ts`, and
one unit test computes the ratio of every changed pair.

## Findings (checked against the code on 2026-12-12)
- **M4, confirmed.** `StackedBars` drew every inline percent label `text-white`, so labels on `SERIES.within`
  (`#8CC3A2`) and `SERIES.behind1` (`#E3A26B`) were 2.0–2.2:1. Only `SupervisorAnalyticsView` turned labels off.
- **M8, confirmed, and wider.** Help was white on `#E5484D` (3.91:1). The young Back pill was `#0E7C86` on gray-800 in
  Dark (2.96:1), and also 4.25:1 in **Gray** (`.theme-gray .bg-white` is `#ECEEF1`), which the report did not list.
- **Low 1, confirmed.** `text-ink-3` on the selected row `#F8EAF2` is 4.15:1.
- **Low 3, confirmed.** White on `#C0601A` is 4.26:1. `gapTone()` (DivergingBars values, LevelGapBar) used the same
  orange as text, and its green `#2E7D4F` is 4.34:1 on the Gray card. Tutor Home already worked round it with a local
  `gapTextTone`; that copy is gone, `gapTone` itself is now text-safe.

## Scope
- `lib/design/tokens.ts`: `contrastRatio(a, b)`, `readableOn(...backgrounds)` (ink or white, whichever reads on all),
  `tokens.orangeText` `#A8521A` and `tokens.greenText` `#276B43`.
- `StackedBars`: the inline label colour is `readableOn(series colour[, hatch])` (theme-independent: segment colours
  are the same in every theme).
- `gapTone`: orange and green from the new tokens. `MyDayView` drops `gapTextTone`.
- `YoungRail` Help: `bg-need-help` (`#C2362B`, 5.45:1). Young `BackPill`: `text-[#0E6E78]` (student ink, 5.13:1 on the
  Gray card), `dark:text-teal-200 dark:border-teal-400` (as the young `ReadAloudButton`).
- `AssessorQueue`: age and tutor name `text-ink-2` on the selected row.
- Exercise player: incorrect letter disc `#A8521A`.
- No layout changes (AUD-wcag-2 owns reflow).

## Tests (`tests/api/contrast-tokens.test.ts`)
- Neg: `readableOn` never picks white on the light series; rendered `StackedBars` (GAP_BUCKETS) has no label under 4.5:1;
  source checks for the old Help red, the incorrect-letter orange and the assessor row.
- Pos: every `SERIES` colour reads under its chosen label colour; `gapTone` values on white, paper and the Gray card;
  each changed pair (Help, Back pill Light/Gray/Dark, letter, assessor row).
- Edge: a 100 % single-segment row (light and dark series); a hatched series picks a colour that reads on both stripes.

## Not done here
- Adding the analytics, assessor and age-band pages to `tests/a11y.spec.ts` (and a 390 px pass) is left to AUD-wcag-7:
  the young pages would still fail on Low 2 (`LevelProgress` `role="meter"` list), which is outside this slice.
