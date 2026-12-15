import { describe, expect, it } from "vitest";
import { SECURITY_HEADERS, withSecurityHeaders } from "./security-headers";

describe("withSecurityHeaders", () => {
  it("adds the headers and keeps the body, status and existing headers", async () => {
    const out = withSecurityHeaders(
      new Response("hello", { status: 201, headers: { "content-type": "text/plain", "x-frame-options": "SAMEORIGIN" } }),
    );
    expect(out.status).toBe(201);
    expect(await out.text()).toBe("hello");
    expect(out.headers.get("content-type")).toBe("text/plain");
    expect(out.headers.get("x-content-type-options")).toBe("nosniff");
    expect(out.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(out.headers.get("x-frame-options")).toBe("SAMEORIGIN");
    expect(out.headers.get("permissions-policy")).toContain("geolocation=(self)");
  });
  it("works on a redirect", () => {
    const out = withSecurityHeaders(Response.redirect("https://ridenalu.com/", 301));
    expect(out.status).toBe(301);
    expect(out.headers.get("x-content-type-options")).toBe("nosniff");
  });
  it("keeps the CSP report-only (never enforcing) until it is verified", () => {
    expect(SECURITY_HEADERS["content-security-policy"]).toBeUndefined();
    expect(SECURITY_HEADERS["content-security-policy-report-only"]).toContain("default-src 'self'");
  });
});
