# WEB-7 SEO basics

**Status:** Done (2.4.0, PR #178).

## Goal
Search engines and link previews read the public site properly.

## Scope
- `app/robots.ts` (allow public pages; disallow `/dashboard`, `/admin`, `/api`, `/invite`), `app/sitemap.ts` (public
  routes + feature pages + role docs), `app/opengraph-image.tsx` (ImageResponse with the wordmark and Pip, no numbers).
- Root metadata: `metadataBase` from `NEXTAUTH_URL` (fallback the production URL), `openGraph`, `twitter`, honest description.

## Tests (`tests/api/seo.test.ts`)
- Negative: sitemap lists no `/dashboard`, `/admin` or `/invite` URL.
- Positive: robots disallows the app; sitemap includes `/`, `/contact`, each feature page.
- Edge: absolute URLs use `metadataBase`.
