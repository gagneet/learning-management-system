// @featuretrace:audit-ip — Client IP for audit logs: only the header set by our own proxy, validated as a single IP.
// Layer: domain
// Data flow: request → clientIp → createAuditLog/auditX ipAddress (every audited route) (global)
// Related: lib/audit.ts, config/nginx/lms
// Tests: tests/api/request-ip.test.ts
//
// Production: Cloudflare → tunnel → Nginx → Next. Nginx resolves the real client from CF-Connecting-IP
// (real_ip_header) and sets X-Real-IP $remote_addr, overwriting whatever the client sent.
// X-Forwarded-For is appended to by each hop, so its first entry is client-controlled: never trust it.
// Deployments with a different proxy set CLIENT_IP_HEADER (e.g. "cf-connecting-ip").
import { isIP } from "node:net";

/** The client IP from the proxy-set header (X-Real-IP, or CLIENT_IP_HEADER), only if it is one valid address; otherwise undefined. */
export function clientIp(request: { headers: Headers }): string | undefined {
  const header = (process.env.CLIENT_IP_HEADER || "x-real-ip").toLowerCase();
  const value = request.headers.get(header)?.trim();
  return value && isIP(value) ? value : undefined;
}
