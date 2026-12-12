# Public website: enquiries and demos (WEB-1 to WEB-11)

**Status (2026-12-10):** Done in 2.4.0 (PRs #170, #173 to #179). Audit done against master `b1684ea` and the live site (2.3.0).

The public site (everything outside sign-in) should make a parent or a centre owner want to ask for a demo, and make it
easy to ask. Today it talks mostly to centre staff, and the only way to ask is an email link.

## Audit findings

### What each page says and asks for
| Route | Says | Calls to action |
|---|---|---|
| `/` | Hybrid small-group tutoring for centres: three role stories, how hybrid sessions work, product facts, the seven feature pages | **Get Started Free** (goes to `/login`), **Explore Features**, **Book a demo** (band, goes to `/contact`) |
| `/features`, `/features/[slug]` | Seven feature pages, one template; each has a striped "Screenshot" placeholder | **Book a demo**, **Sign in** |
| `/about` | What AetherLearn is, beliefs, eight roles, the tech stack | Links to features, privacy, contact |
| `/contact` | "Email us to book a demo" (`mailto:support@…`), support tickets, privacy and legal emails | One mailto button |
| `/support` | Where to ask, nine FAQs (plain `<h3>` + text) | Contact link |
| `/docs`, `/docs/[role]` | Role guides | none |
| `/privacy`, `/terms` | Legal text (`/gdpr` removed 2026-12-10; rights at `/privacy#rights`) | none |
| `/login`, `/invite/[token]` | Sign-in (demo accounts only when `DEMO_LOGINS` allows), set password from an invite | n/a |

### Problems
1. **No enquiry form.** `/contact` is a mailto link, so nothing is stored, nobody inside the app sees a request, and a
   visitor without a mail client set up is stuck. There is no rate limiting or spam protection because there is nothing
   to protect.
2. **The main button is wrong.** "Get Started Free" goes to the sign-in page; there is no self sign-up and no free plan.
   A parent who clicks it meets a password box.
3. **Mobile (390 px) hides the demo button.** The header's **Book a demo** is `hidden sm:inline-flex` and is not in the
   mobile menu either; on a phone the only demo link is the band at the bottom of the page.
4. **Parents and children are an afterthought.** The hero, the seat diagram and most copy are for centre staff. Nothing
   speaks to a child; nothing shows a parent the session report, the "stuck" signal or the Year level view in their terms.
5. **Nothing to try.** No interactive element anywhere; FAQ is static text.
6. **SEO basics missing.** Live `/robots.txt` and `/sitemap.xml` are 404. No Open Graph or Twitter tags, no
   `metadataBase`, and the root fallback description still reads "A comprehensive LMS for managing courses…".
7. **Claims to remove.** `/privacy` and `/terms` cite FERPA (a US law that does not apply) and a "minimum of 7 years"
   audit-log retention the product does not enforce. The site is otherwise careful: no customers, numbers or reviews.
8. **Performance.** Pages are light (home 96 KB HTML, fast TTFB). Four Google font families load on every page (Lexend,
   Inter, Atkinson, JetBrains); `public/aether-learn.png` (2.2 MB) is not referenced anywhere. Feature pages show striped
   "Screenshot" placeholders until GD-4 supplies real screenshots.
9. **Accessibility.** Good base: skip link, one `h1`, labelled regions, 44 px targets, three themes with `dark:` styles,
   axe checks in `tests/a11y.spec.ts`. New work must keep that, and respect `prefers-reduced-motion`.

## Proposed structure

One conversion path everywhere: **Book a demo** → `/contact#book` → a short form → stored as an `Enquiry` → the super
admin sees it at `/admin/enquiries` (and gets an email if email is configured).

Home, top to bottom:
1. **Hero** for both audiences: "Tutoring your child looks forward to. Progress you can see." Pip, a paper kite, flies
   above a short ladder of steps (the Skill Map idea) drawn in SVG. Buttons: **Book a demo**, **Try a question**.
2. **For parents**: the session report after every session, the tutor knows when your child is stuck, Year levels you
   can read, you decide on recordings and photos.
3. **For children**: your own lesson at your level, a Help button, hints after a wrong try, badges for mastering things.
4. **How a session works**: a four-step stepper (plan, learn, get help, report home), keyboard and screen-reader friendly.
5. **Try a question**: pick a Year level and a subject; one real Quick Check question; check it on the server.
6. **Watch**: the two explainer videos, shown only when their URLs are set.
7. **For centres**: a short block and the feature cards (kept).
8. **Questions parents ask**: native `<details>` FAQ.
9. **Demo band**.

Design: the existing paper/ink tokens and role tints stay. One memorable thing: Pip and the kite string, drawn in SVG,
with a single gentle flutter that stops under reduced motion. No invented numbers, testimonials, logos or fake UI.

## Slices

| Slice | PR | Base | What |
|---|---|---|---|
| [WEB-1](../archive/website/WEB-1-enquiry-model.md) | #173 | master | `Enquiry` model, validation, honeypot, per-IP limit, email to the owner |
| [WEB-2](../archive/website/WEB-2-demo-form.md) | #173 | master (with WEB-1) | Book a demo form on `/contact`, privacy notice, mobile header button |
| [WEB-3](../archive/website/WEB-3-admin-enquiries.md) | #174 | WEB-1/2 | `/admin/enquiries` list for the super admin, status changes audited |
| [WEB-4](../archive/website/WEB-4-home-parents-children.md) | #175 | master | Home rewritten for parents and children, Pip, stepper, FAQ, honest buttons |
| [WEB-5](../archive/website/WEB-5-try-a-question.md) | #176 | WEB-4 | Try a question: one Quick Check item per Year level, checked on the server |
| [WEB-6](../archive/website/WEB-6-explainer-videos.md) | #177 | WEB-5 | Explainer video slots from env URLs |
| [WEB-7](../archive/website/WEB-7-seo.md) | #178 | master | robots, sitemap, Open Graph image, root metadata |
| [WEB-8](../archive/website/WEB-8-legal-claims.md) | #179 | master | Remove FERPA and the 7-year retention claim |

### Round 2 (planned 2026-12-11)

| Slice | PR | Base | What |
|---|---|---|---|
| [WEB-9](../archive/website/WEB-9-signed-in-visitors.md) | #212 | master | Signed-in visitors: dashboard link on phones, no header flash, `/login` says you're signed in, no "Book a demo" for users. Done (2.8.0) |
| [WEB-10](WEB-10-feature-screenshots.md) | | after OPS-3 | Real screenshots on the feature pages (with GD-4) |
| [WEB-11](WEB-11-sample-report.md) | | master | An example session report parents can open |

Signed-in pages: the rest of review 3 (finance and centre admin walkthroughs, gray theme) is [OPS-5](../ops/OPS-5-review-3.md).

## Decisions for the owner
- Where enquiry emails go: `ENQUIRY_NOTIFY_TO` (unset = no email; the list in the app is always there).
- The video URLs: `EXPLAINER_CHILDREN_URL`, `EXPLAINER_PARENTS_URL` (plus optional `_POSTER`, `_CAPTIONS`), set before the build.
- Decided 2026-12-10 (`tasks/archive/DECISIONS-2026-12-10.md` 9–11), done in PR #185 (in review):
  `/gdpr` removed; `/privacy` "Your rights" (`#rights`) covers access (APP 12) and correction (APP 13) under the
  Privacy Act 1988 and how to ask; the footer's "Your privacy rights" links there. Audit logs: "kept for at least
  7 years" (financial records) on `/privacy` and `/terms`. `public/aether-learn.png` deleted.
- `/privacy` section 8 says "We comply with COPPA" (a US law). Owner, 2026-12-11: keep it on the demo; checked before production in [OPS-20](../ops/OPS-20-privacy-claims-before-production.md).
