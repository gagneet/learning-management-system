# AUD-performance-2: fonts, logo, favicon and cache headers (P-M2, P-M3, P-L6)

Status: In review: PR #254

## Goal
Every page sends less: no unused font, no 157 KB logo, a small favicon, and public images cached instead of
revalidated on every navigation.

## Findings (verified against master d189f93 and its build output)
- P-M2 holds. The build preloaded 5 woff2 files (`.p.` in `.next/static/media`): Inter 48,260 B (used by no component,
  only `font-inter` in Tailwind), Lexend 39,692 B, JetBrains Mono 31,340 B, Atkinson 400/700 11,208 B + 11,364 B.
- P-M3 holds. `aetherlearn-header-logo.png` 731×213, 156,705 B, shown at most 42 px high. `aetherlearn-favicon.png`
  (the small mark, 142×135, 45 KB) is shown at 36–64 px. Home screenshots 2160 px wide, 195 KB and 116 KB, shown in a
  560 px column. Next serves public files `public, max-age=0`.
- P-L6 holds. `aetherlearn-favicon.ico` 278,643 B (9 sizes up to 256). `public/favicon.ico` was a 47 KB PNG renamed.
  `app/icon.png`/`icon.svg`, every `.svg` logo (250 KB–1 MB embedded bitmaps), the footer logos and `public/images/`
  were referenced nowhere.
- The report's "3 font preloads" after the fix is wrong: with Inter gone and Atkinson not preloaded, 2 remain.

## Scope
- `app/fonts.ts`: Inter deleted (also from `layout.tsx`, `tailwind.config.ts`, `globals.css`); Atkinson `preload: false`
  (still loads where `font-read` / `font-dyslexia` is used).
- Images re-exported once with Pillow (no new dependency): header logo 288×84 (2x), 8.3 KB; small mark 128×122, 8.1 KB;
  `favicon.ico` 16/32 px, 4.2 KB (layout points at `/favicon.ico`); screenshots 1120 px wide, 65 KB and 41 KB.
  Same file names, so no component changes beyond the screenshots' width/height.
- Unused files deleted (list above).
- `next.config.ts` `headers()`: `/aetherlearn-*.png|ico`, `/marketing/*.jpg|png|webp` (image extensions only, so no future page can match) and `/favicon.ico` get
  `public, max-age=604800, stale-while-revalidate=86400`. Not `immutable`: names carry no hash, so a changed file shows
  within a week (rename it if it must show at once). Next's static server only sets its own `max-age=0` when no
  Cache-Control is set, and Nginx passes the header through, so `config/nginx/lms` is unchanged. CloudFlare caches these
  extensions by default and follows the origin header.
- Not done: image optimisation stays off (`unoptimized: true`). Pre-sized files give most of the gain without server
  CPU for resizing or an image cache that each deploy empties.

## Tests (`tests/api/static-assets.test.ts`)
- Neg: no Inter in fonts, layout, Tailwind or CSS; the deleted files are gone; no cache rule for `/`, `/dashboard`,
  `/api/*`, `/aetherlearn`, `/marketing` or `/features/aetherlearn-x` (Next's own `getPathMatch`).
- Pos: exactly one `preload: false`, on Atkinson; logo 84 px high and < 20 KB; mark ≤ 128 px and < 15 KB; favicon a real
  ICO < 5 KB; screenshots ≤ 1120 px; each rule matches the real files and sets a week.
- Edge: no rule is `immutable`. Dark theme: the logo was checked on a dark background after 256-colour quantising
  (same look). Student `font-read` text still gets Atkinson (the variable and `@font-face` are unchanged; only the
  preload link goes).
