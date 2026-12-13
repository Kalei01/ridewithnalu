import { createFileRoute } from "@tanstack/react-router";
import { tooMany, visitorLimit } from "@/lib/home/visitor-limit.server";
import { skylineNow } from "@/lib/skyline/skyline-now.server";

const allow = visitorLimit(20);

/** "Is Skyline running now": today's timetable read at one central station, shared for 2 minutes. */
export const Route = createFileRoute("/api/public/skyline-now")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!allow(request)) return tooMany();
        const data = await skylineNow().catch(() => null);
        return Response.json(data, {
          status: data ? 200 : 503,
          headers: { "cache-control": data ? "public, max-age=30" : "no-store" },
        });
      },
    },
  },
});
