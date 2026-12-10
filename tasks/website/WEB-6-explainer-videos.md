# WEB-6 Explainer video slots

**Status:** Todo. Base: WEB-5. Videos come from GD-5.

## Goal
Show "Learning with AetherLearn" (children) and "Your child's tutoring, at a glance" (parents) when their MP4 URLs are set.

## Scope
- `components/marketing/ExplainerVideo.tsx`: `<video controls preload="none" poster>` with an optional captions `<track>`;
  renders nothing without a URL. URLs from `NEXT_PUBLIC_VIDEO_{CHILDREN,PARENTS}_{URL,POSTER,CAPTIONS}`, documented in
  `.env.production.template`.

## Tests
- Negative: no URL → no section, no heading.
- Positive: URL set → `video` with `controls`, `preload="none"`, title as `aria-label`.
- Edge: captions URL set → `<track kind="captions" srclang="en">`.
