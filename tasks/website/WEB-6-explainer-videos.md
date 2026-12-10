# WEB-6 Explainer video slots

**Status:** Done (2.4.0, PR #177) (base: #176's branch).

## Goal
Show "Learning with AetherLearn" (children) and "Your child's tutoring, at a glance" (parents) when their MP4 URLs are set.

## Scope
- `components/marketing/ExplainerVideo.tsx`: `<video controls preload="none" poster>` with an optional captions `<track>`;
  renders nothing without a URL. URLs from `EXPLAINER_{CHILDREN,PARENTS}_{URL,POSTER,CAPTIONS}`, read at build time (the home page is static),
  documented in `.env.production.template`. Only https://, http:// or site-relative URLs.

## Tests
- Negative: no URL → no section, no heading.
- Positive: URL set → `video` with `controls`, `preload="none"`, title as `aria-label`.
- Edge: captions URL set → `<track kind="captions" srclang="en">`.
