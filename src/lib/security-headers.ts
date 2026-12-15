/**
 * Browser safety headers, set on every response from the Worker.
 *
 * Enforced: no content-type sniffing, a short referrer, no framing by other sites, and only the
 * browser features Nalu uses (location for the app itself; no camera, microphone, payments or USB).
 *
 * The Content-Security-Policy is REPORT-ONLY on purpose: it logs what it would block in the browser
 * console without blocking anything, so an allowlist miss can't break the map, sign-in or alerts.
 * Tighten and enforce it once the console stays quiet on real use. It has no report endpoint.
 */
export const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://accounts.google.com https://static.cloudflareinsights.com https://www.googletagmanager.com https://us.i.posthog.com https://eu.i.posthog.com",
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https: wss:",
  "frame-src https://accounts.google.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "DENY",
  "permissions-policy":
    "geolocation=(self), camera=(), microphone=(), payment=(), usb=(), bluetooth=(), serial=()",
  "content-security-policy-report-only": CSP_REPORT_ONLY,
};

export function withSecurityHeaders(response: Response): Response {
  const secured = new Response(response.body, response);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!secured.headers.has(name)) secured.headers.set(name, value);
  }
  return secured;
}
