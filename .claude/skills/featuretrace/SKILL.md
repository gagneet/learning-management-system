---
name: featuretrace
description: Add/audit @featuretrace markers and generate feature maps (Mermaid flow, mindmap, tour) for a cross-cutting LMS feature. Use when creating files in a 3+ file feature chain, before editing a cross-cutting feature, and in post-implementation audits.
---

# FeatureTrace (LMS)

Every primary file in a cross-cutting feature (page → API route → lib/domain → Prisma model → job/test)
carries a marker in its **first 10 lines**. Keep the block compact (the parser reads 20 lines).

```ts
// @featuretrace:<tag> — <this file's role in the feature>
// Layer: frontend|router|service|domain|cron|model|test|seed|migration|config|docs
// Data flow: <entry> → <route/function> → <Prisma model> (centre-scoped|global|scope param: centreId (SUPER_ADMIN))
// Related: <path>
//          <path>
// Table: <PrismaModel>
// Tests: <tests/... path>
```

Required: `Layer:`, `Data flow:` with a scope qualifier, `Related:`. One tag per feature chain.
Layers here: `frontend` = app/**/page.tsx + components, `router` = app/api/**/route.ts,
`service`/`domain` = lib/**, `cron` = scripts/*.ts jobs, `model` = prisma/schema.prisma.

## Commands (repolens, installed in `.venv-repolens`)

```bash
.venv-repolens/bin/repolens featuretrace map --list                    # tags in the repo
.venv-repolens/bin/repolens featuretrace map <tag> --format tour        # read before editing
.venv-repolens/bin/repolens featuretrace map <tag> --format all --out docs/featuretrace/
.venv-repolens/bin/repolens featuretrace audit <tag> --strict          # marker quality
```

Setup on a fresh clone: `python3 -m venv .venv-repolens && .venv-repolens/bin/pip install -e '/home/gagneet/strata-management/tools/repolens[stack]' PyYAML`.

## Rules
1. Before editing a feature: `--list`, then read its `--format tour`.
2. New file in a 3+ file chain → add the marker. Role changes → update it.
3. After feature work: regenerate the maps into `docs/featuretrace/` and commit them.
