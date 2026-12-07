// @featuretrace:session-expiry — Every request (bar static files and /api/health) first closes LIVE sessions whose time is up, once a minute per process.
// Layer: router
// Data flow: request → closeExpiredThrottled → Session LIVE → COMPLETED (global: every centre)
// Related: lib/tutoring/session-expiry.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { closeExpiredThrottled } from '@/lib/tutoring/session-expiry';

export async function proxy(request: NextRequest) {
  // Force HTTPS in production
  if (
    process.env.NODE_ENV === 'production' &&
    request.headers.get('x-forwarded-proto') !== 'https'
  ) {
    const url = request.nextUrl.clone();
    url.protocol = 'https:';
    return NextResponse.redirect(url);
  }

  // A LIVE session whose time is up is closed before anything reads its status (once a minute per process).
  await closeExpiredThrottled();

  const response = NextResponse.next();

  // Security headers for defense-in-depth
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (process.env.NODE_ENV === 'production') {
    response.headers.set(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains'
    );
  }

  return response;
}

// Apply to all routes except static files, images, favicon, and health endpoint
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - api/health (internal health check endpoint)
     */
    '/((?!_next/static|_next/image|favicon.ico|api/health).*)',
  ],
};
