import { createFileRoute } from "@tanstack/react-router";
import { tooMany, visitorLimit } from "@/lib/home/visitor-limit.server";
import { liveSample } from "@/lib/home/live-sample.server";

const allow = visitorLimit(20);

/** The home page's live sample card (Kapolei → downtown): one shared check, at most every 15 minutes. */
export const Route = createFileRoute("/api/public/home-sample")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!allow(request)) return tooMany();
        const sample = await liveSample().catch(() => null);
        return Response.json(sample, {
          status: sample ? 200 : 503,
          // Short browser cache only: the server decides what is fresh enough.
          headers: { "cache-control": sample ? "public, max-age=60" : "no-store" },
        });
      },
    },
  },
});
