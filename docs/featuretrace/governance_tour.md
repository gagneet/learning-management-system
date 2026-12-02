# FeatureTrace Tour: `governance`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:governance` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/dashboard/supervisor/governance/audit/page.tsx`

> Audit log (template B, dense): filters in the URL, one row per event with a mono timestamp and the

**Data flow:** searchParams → where (centre) → AuditEvent rows → table

**Related files:**
- `lib/audit.ts, app/dashboard/supervisor/governance/approvals/page.tsx`

---

**Step 2** — `components/governance/ApprovalActions.tsx`

> Approve / reject one request (a reason is required to reject); POST → router.refresh.

**Related files:**
- `app/dashboard/supervisor/governance/approvals/page.tsx`

---
