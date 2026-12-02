# FeatureTrace Tour: `ui-card`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:ui-card` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/card.test.tsx` |
| Files in chain | 4 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/dashboard/ActionCardsSection.tsx`

> Role action-card grid, built on LinkCard (one stretched link per card).

**Related files:**
- `components/ui/Card.tsx, components/dashboard/config/dashboardActions.ts`

---

**Step 2** — `components/ui/Card.tsx`

> One card primitive: static Card, LinkCard (stretched title link + secondary actions), StatTile.

**Data flow:** props → <article> with one primary <a> (title) stretched over the card; actions layered above it (global)

**Related files:**
- `components/dashboard/ActionCardsSection.tsx, components/help/HelpRequestList.tsx, app/dashboard/tutor/my-day/MyDayClient.tsx`

---

### 🧪 Test Layer

**Step 3** — `tests/api/card.test.ts`

> Card primitive markup: one primary link named by the title, nothing nested in it, static tiles stay static.

**Related files:**
- `components/ui/Card.tsx`

---

**Step 4** — `tests/ux-cards.spec.ts`

> E2E: whole cards are clickable through one title link; secondary actions keep their own target.

**Data flow:** browser → dashboards → LinkCard/StatTile (stretched link) → target page

**Related files:**
- `components/ui/Card.tsx, components/dashboard/ActionCardsSection.tsx`

---
