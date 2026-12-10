# NOT-5 Error and not-found pages

**Status (2026-12-10):** Todo.

## Goal
A crash or a bad link shows a page in the house style with a way back, not the framework default.

## Scope
- `app/not-found.tsx`: "We couldn't find that page." + link to Home (role-aware via the session) and to Help.
- `app/error.tsx` (client): "Something went wrong on this page." + "Try again" (`reset()`) + Home. No stack or digest
  shown; the digest goes to the console only.
- Danger Banner inside `PageBody`; works in all three themes and the young band (larger text).

## Tests
- Negative: the error page never renders `error.message`.
- Positive: both pages have one h1, a Home link and (error) a Try again button.
- Edge: signed-out visitor on not-found gets a link to `/login`.
