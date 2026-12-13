import { createFileRoute } from "@tanstack/react-router";
import { tooMany, visitorLimit } from "@/lib/home/visitor-limit.server";
import { weeklyUsage } from "@/lib/home/usage-count.server";

const allow = visitorLimit(20);

/** The home page's "trips checked this week" line: one rounded-down, aggregate number, read at most hourly. */
export const Route = createFileRoute("/api/public/home-usage")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!allow(request)) return tooMany();
        const count = await weeklyUsage().catch(() => null);
        return Response.json(
          { count },
          { headers: { "cache-control": count ? "public, max-age=3600" : "public, max-age=300" } },
        );
      },
    },
  },
});
