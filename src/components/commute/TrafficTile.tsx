import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, TrafficCone } from "lucide-react";
import { RoadworkTile } from "@/components/commute/RoadworkTile";
import { getTrafficNow } from "@/lib/traffic-now.functions";
import { RECENT_MS, ago, byNearest, trafficHeadline } from "@/lib/traffic-view";

const KEEP_MS = 15 * 60_000;

/** One shared read for the card and the Browse map. */
export function useTrafficNow(enabled = true) {
  const query = useQuery({
    queryKey: ["traffic-now"],
    queryFn: () => getTrafficNow(),
    enabled,
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
  // A failed update keeps the last list only briefly, on the card and the map alike.
  const expired = query.isError && Date.now() - query.dataUpdatedAt > KEEP_MS;
  return { ...query, data: expired ? undefined : query.data };
}

/** Browse: police-reported accidents right now, newest three, linking to the full /traffic list. */
export function TrafficTile({
  className = "",
  near = null,
}: {
  className?: string;
  /** Where the rider is, when Nalu already knows: the nearest accidents come first. */
  near?: { lat: number; lon: number } | null;
}) {
  const { data, isLoading, isError } = useTrafficNow();
  const now = isError ? Date.now() : (data?.nowMs ?? 0);
  const accidents = data?.checked
    ? data.reports.filter((r) => r.kind === "collision" && now - r.atMs <= RECENT_MS)
    : [];
  const top = (near ? byNearest(accidents, near) : accidents).slice(0, 3);
  const line = isLoading
    ? "Checking police reports…"
    : data
      ? `${trafficHeadline({ ...data, nowMs: now })}${isError ? " Couldn’t update." : ""}`
      : "Can’t get police reports right now. That doesn’t mean the roads are clear.";
  // Red: accidents. Blue: police reports are current and show none. No glow: we don't know,
  // so "unknown" never looks like "all good".
  const clear =
    !isError && data?.checked === true && trafficHeadline(data).startsWith("No accidents");
  const glow = top.length
    ? "border-destructive/70 shadow-[0_0_28px_-4px_var(--color-destructive)]"
    : clear
      ? "border-primary/70 shadow-[0_0_28px_-4px_var(--color-primary)]"
      : "";
  const more = (shown: number) =>
    accidents.length > shown
      ? `${accidents.length - shown} more, and all reports`
      : "All reports and maps";
  // Sized to be read at a glance: big type, nothing cut off, the whole card is one tap.
  return (
    <div className={`nh-card border ${glow} ${className}`}>
      <Link to="/traffic" className="block px-4 py-4">
        <span className="flex items-center gap-2.5">
          <TrafficCone
            aria-hidden="true"
            className={`size-6 shrink-0 ${top.length ? "text-destructive" : "text-muted-foreground"}`}
          />
          <span className="text-2xl font-black tracking-tight text-foreground">
            Traffic right now
          </span>
        </span>
        <span className="mt-1.5 block text-lg font-semibold leading-6 text-foreground/90">
          {line}
        </span>
        {top.length > 0 && near ? (
          <span className="mt-1 block text-base text-muted-foreground [@media(max-height:700px)]:hidden">
            Nearest to you first
          </span>
        ) : null}
        {top.length > 0 ? (
          <span
            role="list"
            className="mt-3 block divide-y divide-white/10 border-t border-white/10"
          >
            {top.map((r, i) => (
              <span
                role="listitem"
                key={r.id}
                // Small phones show two, so "Where to?" stays on screen.
                className={`flex gap-3 py-3 ${i > 0 ? "[@media(max-height:700px)]:hidden" : ""}`}
              >
                <span
                  aria-hidden="true"
                  className="mt-2 size-2.5 shrink-0 rounded-full bg-destructive"
                />
                <span className="min-w-0">
                  <span className="block text-base font-bold text-destructive">{r.label}</span>
                  <span className="block text-xl font-bold leading-7 text-foreground">
                    {r.place}
                  </span>
                  <span className="block text-base text-muted-foreground">
                    {[r.near ? `Near ${r.near}` : null, r.area, ago(r.atMs, now)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
              </span>
            ))}
          </span>
        ) : null}
        <span className="mt-1 flex min-h-11 items-center justify-between gap-2 border-t border-white/10 pt-2 text-lg font-bold text-primary">
          <span className="[@media(max-height:700px)]:hidden">{more(3)}</span>
          <span className="hidden [@media(max-height:700px)]:inline">{more(1)}</span>
          <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
        </span>
      </Link>
      <RoadworkTile />
    </div>
  );
}
