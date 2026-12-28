import { Suspense, lazy, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTrafficNow } from "@/components/commute/TrafficTile";
import { RECENT_MS, byNearest, isDriverReport } from "@/lib/traffic-view";

const TrafficGlMap = lazy(() => import("@/components/TrafficGlMap"));

// Preview for Josh before the Browse map changes: not linked, not indexed.
export const Route = createFileRoute("/map-preview")({
  head: () => ({
    meta: [
      { title: "Nalu traffic map (preview)" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: MapPreview,
});

function MapPreview() {
  const [me, setMe] = useState<{ lat: number; lon: number } | null>(null);
  const [ready, setReady] = useState(false);
  const { data } = useTrafficNow();
  useEffect(() => {
    setReady(true);
    navigator.geolocation?.getCurrentPosition(
      (p) => setMe({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => undefined,
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }, []);
  const placed = data?.checked
    ? data.reports.filter((r) => r.spot && !isDriverReport(r) && data.nowMs - r.atMs <= RECENT_MS)
    : [];
  const reports = me ? byNearest(placed, me) : placed;

  return (
    <main className="flex h-[100dvh] flex-col bg-background text-foreground">
      <div className="px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
        <h1 className="text-2xl font-black">Traffic map (preview)</h1>
        <p className="mt-1 text-base text-muted-foreground">
          Yellow roads are slowing, orange and red are slow. Dots are police reports.
        </p>
      </div>
      <div className="min-h-0 flex-1">
        {ready ? (
          <Suspense fallback={<p className="p-4">Loading map…</p>}>
            <TrafficGlMap me={me} reports={reports} />
          </Suspense>
        ) : null}
      </div>
    </main>
  );
}
