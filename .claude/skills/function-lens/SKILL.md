---
name: function-lens
description: One-page lens for any LMS function — callers (blast radius), guards, tests naming it, and whether the concept already has an owner. Use BEFORE writing a shared helper, before editing a function you did not write, and in audits.
---

# Function Lens (LMS)

```bash
.venv-repolens/bin/repolens lens --lookup <name>      # the lens (path::name, name, or substring)
.venv-repolens/bin/repolens lens similar "<what it does>"   # find an existing helper first
.venv-repolens/bin/repolens lens                       # rebuild the index after code changes
.venv-repolens/bin/repolens lens --check               # digest staleness gate
```

## Use it at four moments
1. **Before writing a helper** — `lens similar` + `--lookup`; reuse the owner (e.g. `ensureCatchUpForAbsence`,
   `gradeAnswers`, `centreTimezone`, curriculum resolvers in `lib/academic/curriculum.ts`).
2. **Before editing a function you didn't write** — `Callers` is the blast radius; open each call site.
3. **Guard in question** — check that the route calls `auth()` + `hasPermission`/`requirePermission` and
   tenancy helpers (`lib/tenancy.ts`).
4. **Audit** — `Proof: no test names this function` means write the test first (TDD).

## Limits
Call edges are name-based (an upper bound); `Proof` is a name match in `tests/`, not coverage.
The full index is a gitignored cache; `.repolens/function_lens_digest.json` is committed.
