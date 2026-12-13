import { createFileRoute } from "@tanstack/react-router";
import { publicJson, visitorLimit } from "@/lib/home/visitor-limit.server";
import { skylineNow } from "@/lib/skyline/skyline-now.server";

const allow = visitorLimit(20);

/** "Is Skyline running now": today's timetable read at one central station, shared for 2 minutes. */
export const Route = createFileRoute("/api/public/skyline-now")({
  server: {
    handlers: {
      GET: ({ request }) =>
        publicJson(request, allow, () => skylineNow(), { ok: "public, max-age=30" }),
    },
  },
});
