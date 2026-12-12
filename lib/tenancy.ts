/**
 * Multi-Tenancy Helper
 * 
 * Provides utilities to enforce centre-based data isolation.
 * CRITICAL: centreId MUST come from session ONLY, never from request.
 */

interface Session {
  user: {
    id: string;
    role: string;
    centerId: string;  // Match NextAuth session spelling
  };
}

/**
 * Get the centreId for database queries
 * 
 * SUPER_ADMIN can query across centres if they provide a centreId.
 * All other roles are locked to their own centre.
 * 
 * @param session - User session
 * @param requestedCentreId - Optional centreId from query params (SUPER_ADMIN only)
 * @returns The centreId to use for filtering
 * 
 * @example
 * // For SUPER_ADMIN querying specific centre
 * const centreId = getCentreIdForQuery(session, query.centreId);
 * 
 * // For all other users (always their own centre)
 * const centreId = getCentreIdForQuery(session);
 */
export function getCentreIdForQuery(
  session: Session | null,
  requestedCentreId?: string
): string {
  if (!session?.user?.centerId) {
    throw new Error("UNAUTHORIZED");
  }

  // SUPER_ADMIN can query other centres
  if (session.user.role === "SUPER_ADMIN" && requestedCentreId) {
    return requestedCentreId;
  }

  // Everyone else locked to their centre
  return session.user.centerId;
}

/**
 * Validate that a resource belongs to the user's centre
 * 
 * @param session - User session
 * @param resourceCentreId - The centreId of the resource being accessed
 * @throws Error if resource is from different centre (unless SUPER_ADMIN)
 * 
 * @example
 * const invoice = await prisma.invoice.findUnique({ where: { id } });
 * validateCentreAccess(session, invoice.centreId);
 */
export function validateCentreAccess(
  session: Session | null,
  resourceCentreId: string
): void {
  if (!session?.user?.centerId) {
    throw new Error("UNAUTHORIZED");
  }

  // SUPER_ADMIN can access any centre
  if (session.user.role === "SUPER_ADMIN") {
    return;
  }

  // Everyone else must match centres
  if (session.user.centerId !== resourceCentreId) {
    throw new Error("FORBIDDEN");
  }
}

/**
 * Validate that centreId is NOT being provided in request body
 * 
 * This is a security check to prevent centreId injection attacks.
 * centreId should ONLY come from session, never from user input.
 * 
 * @param body - Request body
 * @throws Error if centreId found in body
 * 
 * @example
 * const body = await request.json();
 * preventCentreIdInjection(body);
 */
export function preventCentreIdInjection(body: unknown): void {
  if (
    body &&
    typeof body === "object" &&
    ("centreId" in body || "centerId" in body)
  ) {
    throw new Error(
      "SECURITY_VIOLATION: centreId/centerId cannot be provided in request body"
    );
  }
}

/** OPS-12: `?centreId=` for a settings form's request when the page shows a centre the super admin picked (client-safe). */
export const centreQuery = (centreId: string | undefined): string =>
  centreId ? `?centreId=${encodeURIComponent(centreId)}` : "";
