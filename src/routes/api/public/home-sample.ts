import { createFileRoute } from "@tanstack/react-router";
import { publicJson, visitorLimit } from "@/lib/home/visitor-limit.server";
import { liveSample } from "@/lib/home/live-sample.server";

const allow = visitorLimit(20);

/** The home page's live sample card (Kapolei → downtown): one shared check, at most every 15 minutes. */
export const Route = createFileRoute("/api/public/home-sample")({
  server: {
    handlers: {
      // Short browser cache only: the server decides what is fresh enough.
      GET: ({ request }) =>
        publicJson(request, allow, () => liveSample(), { ok: "public, max-age=60" }),
    },
  },
});
