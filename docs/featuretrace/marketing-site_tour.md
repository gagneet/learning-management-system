# FeatureTrace Tour: `marketing-site`

> **Auto-generated** by `repolens featuretrace map` from `@featuretrace:marketing-site` markers.
> Edit the markers in source files; re-run to refresh this tour.

---

## Quick Reference

| Aspect | Detail |
|--------|--------|
| Test files | `tests/api/admin-enquiries.test.ts`, `tests/api/enquiry-form.test.ts`, `tests/api/enquiry-form.test.ts, tests/api/marketing-routes.test.ts`, `tests/api/enquiry.test.ts, tests/api/admin-enquiries.test.ts (setEnquiryStatus)`, `tests/api/enquiry.test.ts, tests/api/enquiry-form.test.ts`, `tests/api/explainer-videos.test.ts, tests/api/wcag-media-motion.test.ts`, `tests/api/login-sign-in.test.ts`, `tests/api/login-sign-in.test.ts, tests/login.spec.ts (selectors: "Email Address", "Password" textboxes, "Sign In" button)`, `tests/api/marketing-pages.test.ts`, `tests/api/marketing-pages.test.ts, tests/api/wf13-polish.test.ts, tests/home.spec.ts`, `tests/api/marketing-routes.test.ts`, `tests/api/sample-questions.test.ts`, `tests/api/sample-questions.test.ts, tests/api/marketing-pages.test.ts`, `tests/api/seo.test.ts`, `tests/home.spec.ts`, `tests/navigation-wayfinding.spec.ts (public header and footer, no breadcrumbs)` |
| Files in chain | 49 |

---

## Step-by-Step Walkthrough

### 🖥 Frontend Layer

**Step 1** — `app/about/page.tsx`

> /about (template H): what AetherLearn is, what it believes, who uses it, how it is built.

**Related files:**
- `components/templates/DocPage.tsx, components/marketing/Prose.tsx`

---

**Step 2** — `app/admin/enquiries/page.tsx`

> WEB-3: /admin/enquiries, every Book a demo request for the super admin, with status New / Contacted / Closed.

**Data flow:** searchParams → parseListParams(ENQUIRIES_SPEC) → enquiriesWhere → Enquiry rows; status form → updateEnquiryStatus (global)

**Related files:**
- `app/admin/enquiries/actions.ts, lib/list-specs.ts, app/contact/EnquiryForm.tsx`

---

**Step 3** — `app/contact/EnquiryForm.tsx`

> Book a demo form (WEB-2): works without JavaScript; errors per field, then a plain confirmation.

**Data flow:** form → sendEnquiry (server action) → submitEnquiry → Enquiry (global)

**Related files:**
- `app/contact/actions.ts, lib/marketing/enquiry.ts, app/privacy/page.tsx (#enquiries)`

---

**Step 4** — `app/contact/page.tsx`

> /contact (template H): the Book a demo form (WEB-2), then support, privacy and legal channels.

**Data flow:** EnquiryForm → sendEnquiry (app/contact/actions.ts) → Enquiry (global)

**Related files:**
- `components/Header.tsx ("Book a demo" links to #book), app/contact/EnquiryForm.tsx, app/support/page.tsx`

---

**Step 5** — `app/docs/page.tsx`

> /docs (template H): a guide to each role's pages, plus the API basics.

**Data flow:** GUIDES (lib/guides.ts) → links (global)

**Related files:**
- `lib/navigation.ts (the page names used here), docs/user-guides/*, config/nginx/lms (rate limits)`

---

**Step 6** — `app/features/[slug]/page.tsx`

> /features/{slug}: the seven feature pages, one shared template (intro, screenshot slot, 3 points, related).

**Data flow:** params.slug → featureBySlug (lib/marketing/features.ts) → FeatureTemplate; unknown slugs 404 (static params only)

**Related files:**
- `components/marketing/FeatureTemplate.tsx`

---

**Step 7** — `app/features/page.tsx`

> /features: index of the seven feature pages.

**Related files:**
- `components/marketing/FeatureIndex.tsx, app/features/[slug]/page.tsx`

---

**Step 8** — `app/for-centres/page.tsx`

> /for-centres (template H): the AetherLearn software, which our own centres run on, offered to other tutoring centres by arrangement.

**Data flow:** static copy + lib/marketing/features.ts → DocPage (global)

**Related files:**
- `components/marketing/HomeContent.tsx (links here), app/contact/page.tsx (#book), tasks/site/for-centres-agreement-outline.md (owner's lawyer; unpublished)`

---

**Step 9** — `app/layout.tsx`

> Root metadata: base URL, description, Open Graph and Twitter cards (WEB-7).

**Data flow:** localStorage.themeMode → <html class=theme-*|dark>

**Related files:**
- `contexts/ThemeContext.tsx`
- `app/globals.css`

---

**Step 10** — `app/login/LoginForm.tsx`

> /login form (template F, split screen): brand panel | email + password form, young-learner help with the centre device switch, demo accounts (passed in by the server page only when enabled).

**Data flow:** form → signInAndOpenDashboard (next-auth signIn("credentials", redirect: false); CSRF token handled by next-auth/react) → page load of /dashboard (global)

**Related files:**
- `app/login/sign-in.ts, components/marketing/LoginAside.tsx, components/CentreDeviceToggle.tsx, tests/helpers/login.ts`

---

**Step 11** — `app/login/sign-in.ts`

> /login submit: next-auth signIn (redirect: false), then one normal page load of /dashboard.

**Data flow:** email + password → signIn("credentials") → open("/dashboard") → 307 to the role home (global)

**Related files:**
- `app/login/LoginForm.tsx, app/dashboard/page.tsx`

---

**Step 12** — `app/opengraph-image.tsx`

> WEB-7: the card shown when a public page is shared (1200×630): wordmark, line, and a paper kite. No numbers.

**Data flow:** static → ImageResponse (built once) → og:image / twitter:image on every page without its own (global)

**Related files:**
- `app/layout.tsx, components/marketing/Pip.tsx (WEB-4; same colours)`

---

**Step 13** — `app/page.tsx`

> Home (/): the public marketing page in the redesign system.

**Related files:**
- `components/marketing/HomeContent.tsx, components/marketing/MarketingShell.tsx`

---

**Step 14** — `app/privacy/page.tsx`

> /privacy (template H, long form with a contents sidebar). "Your rights" (#rights) states the

**Related files:**
- `components/templates/DocPage.tsx, components/marketing/Prose.tsx, app/terms/page.tsx, components/Footer.tsx`

---

**Step 15** — `app/support/page.tsx`

> /support (template H): where to get help, and answers to common questions (product facts only).

**Related files:**
- `app/contact/page.tsx, app/docs/page.tsx, lib/config/gamification.ts, lib/catchups.ts`

---

**Step 16** — `app/terms/page.tsx`

> /terms (template H, long form with a contents sidebar). Terms wording unchanged by the redesign.

**Related files:**
- `components/templates/DocPage.tsx, components/marketing/Prose.tsx, app/privacy/page.tsx`

---

**Step 17** — `components/marketing/DemoBand.tsx`

> Closing call to action on marketing pages: book a demo or read the docs.

**Related files:**
- `components/marketing/HomeContent.tsx, components/marketing/DashboardOr.tsx (WEB-9: signed in → Go to dashboard), components/marketing/FeatureIndex.tsx`

---

**Step 18** — `components/marketing/ExplainerVideos.tsx`

> WEB-6: the two GD-5 explainer videos on the home page; each appears only when its MP4 URL is set.

**Data flow:** EXPLAINER_{CHILDREN,PARENTS}_{URL,POSTER,CAPTIONS} (read per request: the public pages are dynamic, see MarketingSession) → explainerVideos → <video> (global)

**Related files:**
- `components/marketing/HomeContent.tsx, .env.production.template, tasks/archive/guides/GD-5-explainer-videos.md`
- `media/explainers/*/SPEC.md + compositions/captions.html (the source of TRANSCRIPTS; AUD-wcag-6)`

---

**Step 19** — `components/marketing/FeatureIcon.tsx`

> Lucide icon for each feature page (decorative).

**Related files:**
- `lib/marketing/features.ts`

---

**Step 20** — `components/marketing/FeatureIndex.tsx`

> /features: every feature page as a card, then a demo call to action.

**Data flow:** lib/marketing/features.ts FEATURES → cards (pure view) ← app/features/page.tsx

**Related files:**
- `components/marketing/FeatureTemplate.tsx`

---

**Step 21** — `components/marketing/FeatureTemplate.tsx`

> The one feature template (page plan H): intro, screenshot slot, three points, related features.

**Data flow:** lib/marketing/features.ts Feature → this view (pure, no hooks) ← app/features/[slug]/page.tsx

**Related files:**
- `components/marketing/MarketingShell.tsx, components/marketing/ScreenshotSlot.tsx`

---

**Step 22** — `components/marketing/HomeContent.tsx`

> Home page body (WEB-4): hero for parents and children with Pip, For parents, For children, how a session works, for centres, FAQ, demo band.

**Data flow:** static copy (facts from docs/user-guides/roles/{parent,student}.md) + lib/marketing/features.ts → this view ← app/page.tsx (global)

**Related files:**
- `components/marketing/{Pip,HowItWorks,TryAQuestion,ExplainerVideos,DemoBand,MarketingShell}.tsx, lib/tutoring/capacity.ts (EFFECTIVE_GROUP_SIZE)`

---

**Step 23** — `components/marketing/HowItWorks.tsx`

> "How a session works" stepper on the home page (WEB-4): four steps, each told for the child and for the parent.

**Data flow:** SESSION_STEPS (static, product facts from docs/user-guides/roles/{student,parent}.md) → buttons + one panel (global)

**Related files:**
- `components/marketing/HomeContent.tsx`

---

**Step 24** — `components/marketing/LoginAside.tsx`

> Login split screen, left half: brand panel with the logo (home link) and what the product is for.

**Related files:**
- `app/login/page.tsx`

---

**Step 25** — `components/marketing/MarketingShell.tsx`

> Public page frame: the public header and footer around a 1200 px content column.

**Data flow:** app/{page,features,about,contact,support,docs,privacy,terms} → MarketingShell → MarketingSession (WEB-9: server session) → Header + page + Footer

**Related files:**
- `components/Header.tsx, components/Footer.tsx, components/templates/DocPage.tsx`

---

**Step 26** — `components/marketing/Pip.tsx`

> Pip, the paper-kite mascot from the children's explainer (media/explainers/children/compositions/pip.html), as a still SVG.

**Data flow:** static SVG (decorative) ← components/marketing/HomeContent.tsx (global)

**Related files:**
- `app/globals.css (.pip-flutter: one flutter under 5 s, off under prefers-reduced-motion), tasks/archive/guides/GD-5-storylines.md`

---

**Step 27** — `components/marketing/Prose.tsx`

> Building blocks for long-form public pages inside DocPage (sections the contents sidebar links to, lists, callouts).

**Related files:**
- `components/templates/DocPage.tsx, app/{about,contact,support,docs,privacy,terms}/page.tsx`

---

**Step 28** — `components/marketing/ScreenshotSlot.tsx`

> Striped screenshot slot for feature pages, until real product screenshots are supplied.

**Related files:**
- `components/marketing/FeatureTemplate.tsx, design_handoff_aetherlearn/README.md (striped placeholders)`

---

**Step 29** — `components/marketing/TryAQuestion.tsx`

> WEB-5: Try a question on the home page: pick a subject and a school year, answer one real Quick Check item.

**Data flow:** SAMPLE_QUESTIONS (props, no answer key) → answer → checkTryQuestion (server action) → right/hint shown in an aria-live region (global)

**Related files:**
- `lib/marketing/sample-questions.ts, components/marketing/try-question-action.ts, components/marketing/HomeContent.tsx`

---

### 🔌 Router Layer

**Step 30** — `app/admin/enquiries/actions.ts`

> WEB-3: the status change on /admin/enquiries (super admin only, audited).

**Data flow:** status form → updateEnquiryStatus → setEnquiryStatus (lib/marketing/enquiry.ts) → Enquiry + AuditEvent (global)

**Related files:**
- `app/admin/enquiries/page.tsx`

---

**Step 31** — `app/contact/actions.ts`

> Book a demo form's server action: the client IP from the proxy header, then submitEnquiry.

**Data flow:** /contact EnquiryForm → sendEnquiry → submitEnquiry (lib/marketing/enquiry.ts) → Enquiry (global)

**Related files:**
- `app/contact/EnquiryForm.tsx, lib/marketing/enquiry.ts, lib/request-ip.ts`

---

**Step 32** — `app/robots.ts`

> WEB-7: /robots.txt — the public site is open to search engines; the app, API and invites are not.

**Data flow:** siteUrl → MetadataRoute.Robots (global)

---

**Step 33** — `app/sitemap.ts`

> WEB-7: /sitemap.xml — every public page, feature page and role guide.

**Data flow:** FEATURE_SLUGS + GUIDES + fixed public routes → MetadataRoute.Sitemap (global)

**Related files:**
- `lib/marketing/features.ts, lib/guides.ts`

---

**Step 34** — `components/marketing/try-question-action.ts`

> WEB-5: checks a Try a question answer on the server, so the answer key never reaches the page.

**Data flow:** TryAQuestion → checkTryQuestion → checkSample (lib/marketing/sample-questions.ts) (global)

**Related files:**
- `components/marketing/TryAQuestion.tsx`

---

### ⚙️ Service Layer

**Step 35** — `lib/marketing/enquiry.ts`

> Book a demo / enquiry (WEB-1): server-side validation, honeypot, per-IP limit, store, owner email.

**Data flow:** /contact form → app/contact/actions.ts → submitEnquiry(form, clientIp) → Enquiry (+ sendEmail to ENQUIRY_NOTIFY_TO) (global)

**Related files:**
- `prisma/schema.prisma (Enquiry), lib/email.ts, lib/request-ip.ts`

---

### 🏛 Domain Layer

**Step 36** — `lib/marketing/features.ts`

> The seven feature pages' content: one record each, rendered by the shared feature template.

**Data flow:** FEATURES → app/features/[slug]/page.tsx → components/marketing/FeatureTemplate.tsx; app/features/page.tsx; app/page.tsx

**Related files:**
- `components/marketing/FeatureTemplate.tsx, components/marketing/FeatureIndex.tsx, components/marketing/HomeContent.tsx`

---

**Step 37** — `lib/marketing/sample-questions.ts`

> WEB-5: Try a question — one Quick Check item from each year's first step without a reading passage.

**Data flow:** ALL_STEPS → stepExercise → publicQuestions → SAMPLE_QUESTIONS (home page); answer → checkSample → checkOneAnswer (global)

**Related files:**
- `components/marketing/TryAQuestion.tsx, components/marketing/actions.ts, lib/exercises.ts`

---

### 🔧 Config Layer

**Step 38** — `lib/marketing/site.ts`

> WEB-7: the public site's own URL for absolute links (sitemap, robots, Open Graph).

**Data flow:** NEXTAUTH_URL (must match the public URL, CLAUDE.md) → siteUrl → app/{layout,robots,sitemap}.ts (global)

---

### 🧪 Test Layer

**Step 39** — `tests/api/admin-enquiries.test.ts`

> WEB-3: the super admin's enquiries list (filters, search) and audited status changes.

**Related files:**
- `lib/marketing/enquiry.ts (setEnquiryStatus), lib/list-specs.ts (ENQUIRIES_SPEC), app/admin/enquiries/page.tsx`

---

**Step 40** — `tests/api/enquiry-form.test.ts`

> WEB-2: the Book a demo form on /contact and the header's demo link on phones.

**Related files:**
- `app/contact/EnquiryForm.tsx, app/contact/page.tsx, components/Header.tsx, lib/marketing/enquiry.ts`

---

**Step 41** — `tests/api/enquiry.test.ts`

> WEB-1: Book a demo / enquiry validation, honeypot, per-IP limit and the owner email.

**Related files:**
- `lib/marketing/enquiry.ts`

---

**Step 42** — `tests/api/explainer-videos.test.ts`

> WEB-6: explainer video slots on the home page, shown only when their URLs are set.

**Related files:**
- `components/marketing/ExplainerVideos.tsx`

---

**Step 43** — `tests/api/legal-claims.test.ts`

> WEB-8 / decisions 9–10 (2026-12-10): the legal pages make no claims the product does not back

**Related files:**
- `app/privacy/page.tsx, app/terms/page.tsx, components/Footer.tsx, app/sitemap.ts`

---

**Step 44** — `tests/api/marketing-pages.test.ts`

> Public site: feature data, the feature template, the home page body and the login aside.

**Related files:**
- `lib/marketing/features.ts, components/marketing/*.tsx, app/page.tsx, app/features/[slug]/page.tsx`

---

**Step 45** — `tests/api/marketing-routes.test.ts`

> Every public page renders one main and one h1 in the public shell; doc pages' contents link to real sections.

**Related files:**
- `app/{page,features,about,contact,support,docs,privacy,terms}, components/marketing/MarketingShell.tsx`

---

**Step 46** — `tests/api/sample-questions.test.ts`

> WEB-5: Try a question on the home page — one real Quick Check item per subject and year, checked on the server.

**Related files:**
- `lib/marketing/sample-questions.ts, components/marketing/TryAQuestion.tsx`

---

**Step 47** — `tests/api/seo.test.ts`

> WEB-7: robots.txt, sitemap.xml and the root metadata (Open Graph) for the public site.

**Related files:**
- `app/robots.ts, app/sitemap.ts, app/layout.tsx, lib/marketing/site.ts`

---

**Step 48** — `tests/api/wcag-media-motion.test.ts`

> AUD-wcag-6: explainer transcripts (1.2.3/1.2.5), Pip's finite flutter (2.2.2),

**Data flow:** tests → components/marketing/ExplainerVideos.tsx · app/globals.css · components/ui/Banner.tsx · ReadAloud buttons (global)

**Related files:**
- `tasks/archive/audit/AUD-wcag-6.md, media/explainers/*/compositions/captions.html`

---

### 📦 Uncategorised (add `Layer:` to improve this tour)

**Step 49** — `lib/list-specs.ts`

> WEB-3: the super admin's enquiries list (global: enquiries have no centre).

---
