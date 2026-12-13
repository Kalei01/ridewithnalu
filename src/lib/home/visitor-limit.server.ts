import { createRateLimiter } from "@/lib/rate-limit";

/**
 * A per-visitor backstop for the home page's public endpoints: far above what
 * a person's page does (one check every 2 minutes), it stops scripts looping.
 */
export function visitorLimit(max: number, windowMs = 60_000) {
  const allow = createRateLimiter(max, windowMs);
  return (request: Request): boolean => {
    const ip =
      request.headers.get("cf-connecting-ip")?.trim() ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    // No address to tell visitors apart (local dev, odd proxies): one shared bucket would lock
    // everyone out together, so these requests are not limited.
    if (!ip) return true;
    return allow(ip);
  };
}

export const tooMany = () =>
  Response.json(null, {
    status: 429,
    headers: { "cache-control": "no-store", "retry-after": "60" },
  });

/**
 * The shared answer shape of the public home endpoints: limit per visitor, then JSON with
 * cache headers. A null result is a 503 and never cached.
 */
export async function publicJson<T>(
  request: Request,
  allow: (request: Request) => boolean,
  load: () => Promise<T | null>,
  cache: { ok: string | ((data: T) => string); empty?: string },
): Promise<Response> {
  if (!allow(request)) return tooMany();
  const data = await load().catch(() => null);
  return Response.json(data, {
    status: data === null ? 503 : 200,
    headers: {
      "cache-control":
        data === null
          ? (cache.empty ?? "no-store")
          : typeof cache.ok === "string"
            ? cache.ok
            : cache.ok(data),
    },
  });
}
