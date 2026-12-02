# FeatureTrace Tour: `child-switcher`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:child-switcher` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 3 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `components/shell/ChildSwitcher.tsx`

> Header pill: pick which child every parent page shows; stays on the same page.

**Data flow:** click → cookie al_child → router.refresh() → parent pages read selectedChild()

**Related files:**
- `lib/parent-child.ts`
- `components/shell/ParentNav.tsx`

---

### 🏛 Domain Layer

**Step 2** — `lib/parent-child.ts`

> Which of a parent's children the parent pages show: the header pill's choice, else the first child.

**Data flow:** ChildSwitcher → cookie al_child → selectedChild(children, cookie) on parent pages

**Related files:**
- `components/shell/ChildSwitcher.tsx`
- `components/shell/AppShellFrame.tsx`

---

### 🧪 Test Layer

**Step 3** — `tests/api/parent-child.test.ts`

> The header's child choice only ever selects one of the parent's own children.

**Related files:**
- `lib/parent-child.ts`

---
