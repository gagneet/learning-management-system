# FeatureTrace Tour: `audit-ip`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:audit-ip` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/request-ip.test.ts` |
| Files in chain | 2 |

---

## Step-by-Step Walkthrough

### 🏛 Domain Layer

**Step 1** — `lib/request-ip.ts`

> Client IP for audit logs: only the header set by our own proxy, validated as a single IP.

**Data flow:** request → clientIp → createAuditLog/auditX ipAddress (every audited route) (global)

**Related files:**
- `lib/audit.ts, config/nginx/lms`

---

### 🧪 Test Layer

**Step 2** — `tests/api/request-ip.test.ts`

> The audit log's client IP comes only from the header our own proxy sets, never X-Forwarded-For.

**Data flow:** request headers → clientIp → audit ipAddress; source sweep: no X-Forwarded-For reads (global)

**Related files:**
- `lib/request-ip.ts, config/nginx/lms (real_ip_header CF-Connecting-IP; proxy_set_header X-Real-IP $remote_addr)`

---
