// @featuretrace:same-origin — AUD-security-9 (A-L9): API writes from another site are refused before any route runs.
// Layer: router
// Data flow: proxy.ts → crossSiteWrite(method, path, Origin, Host) → 403 (global)
// Related: proxy.ts
// Tests: tests/api/aud-security-9-helpers.test.ts

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * True when a browser sent an API write from another origin. SameSite=Lax cookies already stop other sites, but not
 * other hosts on the same site (any *.gagneet.com); a browser always sends Origin on a cross-origin POST, so a write whose
 * Origin names a host other than this one (or the public URL in NEXTAUTH_URL) is refused. No Origin (curl, server to
 * server, same-origin GET) passes: cookies are what CSRF rides on, and a browser that sends them sends Origin too.
 */
export function crossSiteWrite(
  method: string,
  pathname: string,
  origin: string | null,
  host: string | null,
  publicUrl: string | undefined = process.env.NEXTAUTH_URL,
): boolean {
  if (SAFE_METHODS.has(method.toUpperCase()) || !pathname.startsWith("/api/") || !origin) return false;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return true; // "null" (sandboxed frame, file:) or garbage
  }
  if (host && originHost === host) return false;
  try {
    return !publicUrl || new URL(publicUrl).host !== originHost;
  } catch {
    return true;
  }
}
