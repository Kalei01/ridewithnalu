import { createFileRoute } from "@tanstack/react-router";
import { publicJson, visitorLimit } from "@/lib/home/visitor-limit.server";
import { commuteNow } from "@/lib/home/commute-now.server";
import { parsePickerPair } from "@/lib/home/commute-picker";

const allow = visitorLimit(30);

/**
 * The home and guide picker's live answer for one pair of fixed places
 * (?from=<areaId>&to=<destinationId>). Ids outside the fixed lists are refused with 400.
 */
export const Route = createFileRoute("/api/public/commute-now")({
  server: {
    handlers: {
      GET: ({ request }) => {
        const url = new URL(request.url);
        const from = url.searchParams.get("from");
        const to = url.searchParams.get("to");
        if (!parsePickerPair(from, to))
          return Response.json(null, { status: 400, headers: { "cache-control": "no-store" } });
        return publicJson(
          request,
          allow,
          async () => {
            const result = await commuteNow(from, to);
            return result === "invalid" ? null : result;
          },
          {
            ok: (data) => (data.state === "closed" ? "public, max-age=300" : "public, max-age=60"),
          },
        );
      },
    },
  },
});
