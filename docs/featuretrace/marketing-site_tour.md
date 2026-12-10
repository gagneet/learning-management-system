# FeatureTrace Tour: `marketing-site`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:marketing-site` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/login-sign-in.test.ts`, `tests/api/login-sign-in.test.ts, tests/login.spec.ts (selectors: "Email Address", "Password" textboxes, "Sign In" button)`, `tests/api/marketing-pages.test.ts`, `tests/api/marketing-pages.test.ts, tests/api/wf13-polish.test.ts (seats = default group size), tests/home.spec.ts`, `tests/home.spec.ts`, `tests/navigation-wayfinding.spec.ts (public header and footer, no breadcrumbs)` |
| Files in chain | 24 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/about/page.tsx`

> /about (template H): what AetherLearn is, what it believes, who uses it, how it is built.

**Related files:**
- `components/templates/DocPage.tsx, components/marketing/Prose.tsx`

---

**Step 2** — `app/contact/page.tsx`

> /contact (template H): book a demo, get support, privacy and legal requests, all by email.

**Related files:**
- `components/Header.tsx ("Book a demo" links here), app/support/page.tsx`

---

**Step 3** — `app/docs/page.tsx`

> /docs (template H): a guide to each role's pages, plus the API basics.

**Data flow:** GUIDES (lib/guides.ts) → links (global)

**Related files:**
- `lib/navigation.ts (the page names used here), docs/user-guides/*, config/nginx/lms (rate limits)`

---

**Step 4** — `app/features/[slug]/page.tsx`

> /features/{slug}: the seven feature pages, one shared template (intro, screenshot slot, 3 points, related).

**Data flow:** params.slug → featureBySlug (lib/marketing/features.ts) → FeatureTemplate; unknown slugs 404 (static params only)

**Related files:**
- `components/marketing/FeatureTemplate.tsx`

---

**Step 5** — `app/features/page.tsx`

> /features: index of the seven feature pages.

**Related files:**
- `components/marketing/FeatureIndex.tsx, app/features/[slug]/page.tsx`

---

**Step 6** — `app/gdpr/page.tsx`

> /gdpr "Privacy & data" (template H, long form with a contents sidebar). Wording unchanged except the placeholder phone number, removed.

**Related files:**
- `components/templates/DocPage.tsx, components/marketing/Prose.tsx, app/privacy/page.tsx`

---

**Step 7** — `app/login/LoginForm.tsx`

> /login form (template F, split screen): brand panel | email + password form, young-learner help with the centre device switch, demo accounts (passed in by the server page only when enabled).

**Data flow:** form → signInAndOpenDashboard (next-auth signIn("credentials", redirect: false); CSRF token handled by next-auth/react) → page load of /dashboard (global)

**Related files:**
- `app/login/sign-in.ts, components/marketing/LoginAside.tsx, components/CentreDeviceToggle.tsx, tests/helpers/login.ts`

---

**Step 8** — `app/login/sign-in.ts`

> /login submit: next-auth signIn (redirect: false), then one normal page load of /dashboard.

**Data flow:** email + password → signIn("credentials") → open("/dashboard") → 307 to the role home (global)

**Related files:**
- `app/login/LoginForm.tsx, app/dashboard/page.tsx`

---

**Step 9** — `app/page.tsx`

> Home (/): the public marketing page in the redesign system.

**Related files:**
- `components/marketing/HomeContent.tsx, components/marketing/MarketingShell.tsx`

---

**Step 10** — `app/privacy/page.tsx`

> /privacy (template H, long form with a contents sidebar). Policy wording unchanged by the redesign.

**Related files:**
- `components/templates/DocPage.tsx, components/marketing/Prose.tsx, app/terms/page.tsx, app/gdpr/page.tsx`

---

**Step 11** — `app/support/page.tsx`

> /support (template H): where to get help, and answers to common questions (product facts only).

**Related files:**
- `app/contact/page.tsx, app/docs/page.tsx, lib/config/gamification.ts, lib/catchups.ts`

---

**Step 12** — `app/terms/page.tsx`

> /terms (template H, long form with a contents sidebar). Terms wording unchanged by the redesign.

**Related files:**
- `components/templates/DocPage.tsx, components/marketing/Prose.tsx, app/privacy/page.tsx`

---

**Step 13** — `components/marketing/DemoBand.tsx`

> Closing call to action on marketing pages: book a demo or read the docs.

**Related files:**
- `components/marketing/HomeContent.tsx, components/marketing/FeatureIndex.tsx`

---

**Step 14** — `components/marketing/FeatureIcon.tsx`

> Lucide icon for each feature page (decorative).

**Related files:**
- `lib/marketing/features.ts`

---

**Step 15** — `components/marketing/FeatureIndex.tsx`

> /features: every feature page as a card, then a demo call to action.

**Data flow:** lib/marketing/features.ts FEATURES → cards (pure view) ← app/features/page.tsx

**Related files:**
- `components/marketing/FeatureTemplate.tsx`

---

**Step 16** — `components/marketing/FeatureTemplate.tsx`

> The one feature template (page plan H): intro, screenshot slot, three points, related features.

**Data flow:** lib/marketing/features.ts Feature → this view (pure, no hooks) ← app/features/[slug]/page.tsx

**Related files:**
- `components/marketing/MarketingShell.tsx, components/marketing/ScreenshotSlot.tsx`

---

**Step 17** — `components/marketing/HomeContent.tsx`

> Home page body: hero, three role stories, how hybrid sessions work, proof (product facts only), features, CTA.

**Data flow:** static copy + lib/marketing/features.ts → this view (pure, no hooks) ← app/page.tsx

**Related files:**
- `components/marketing/MarketingShell.tsx, lib/tutoring/capacity.ts (EFFECTIVE_GROUP_SIZE), lib/config/gamification.ts`

---

**Step 18** — `components/marketing/LoginAside.tsx`

> Login split screen, left half: brand panel with the logo (home link) and what the product is for.

**Related files:**
- `app/login/page.tsx`

---

**Step 19** — `components/marketing/MarketingShell.tsx`

> Public page frame: the public header and footer around a 1200 px content column.

**Data flow:** app/{page,features,about,contact,support,docs,privacy,terms,gdpr} → MarketingShell → Header + page + Footer

**Related files:**
- `components/Header.tsx, components/Footer.tsx, components/templates/DocPage.tsx`

---

**Step 20** — `components/marketing/Prose.tsx`

> Building blocks for long-form public pages inside DocPage (sections the contents sidebar links to, lists, callouts).

**Related files:**
- `components/templates/DocPage.tsx, app/{about,contact,support,docs,privacy,terms,gdpr}/page.tsx`

---

**Step 21** — `components/marketing/ScreenshotSlot.tsx`

> Striped screenshot slot for feature pages, until real product screenshots are supplied.

**Related files:**
- `components/marketing/FeatureTemplate.tsx, design_handoff_aetherlearn/README.md (striped placeholders)`

---

### 🏛 Domain Layer

**Step 22** — `lib/marketing/features.ts`

> The seven feature pages' content: one record each, rendered by the shared feature template.

**Data flow:** FEATURES → app/features/[slug]/page.tsx → components/marketing/FeatureTemplate.tsx; app/features/page.tsx; app/page.tsx

**Related files:**
- `components/marketing/FeatureTemplate.tsx, components/marketing/FeatureIndex.tsx, components/marketing/HomeContent.tsx`

---

### 🧪 Test Layer

**Step 23** — `tests/api/marketing-pages.test.ts`

> Public site: feature data, the feature template, the home page body and the login aside.

**Related files:**
- `lib/marketing/features.ts, components/marketing/*.tsx, app/page.tsx, app/features/[slug]/page.tsx`

---

**Step 24** — `tests/api/marketing-routes.test.ts`

> Every public page renders one main and one h1 in the public shell; doc pages' contents link to real sections.

**Related files:**
- `app/{page,features,about,contact,support,docs,privacy,terms,gdpr}, components/marketing/MarketingShell.tsx`

---
