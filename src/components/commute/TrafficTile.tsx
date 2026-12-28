import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, TrafficCone } from "lucide-react";
import { getTrafficNow } from "@/lib/traffic-now.functions";
import { RECENT_MS, ago, trafficHeadline } from "@/lib/traffic-view";

const KEEP_MS = 15 * 60_000;

/** Browse: police-reported accidents right now, newest two, linking to the full /traffic list. */
export function TrafficTile({ className = "" }: { className?: string }) {
  const {
    data: latest,
    isLoading,
    isError,
    dataUpdatedAt,
  } = useQuery({
    queryKey: ["traffic-now"],
    queryFn: () => getTrafficNow(),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
  // A failed update keeps the last list only briefly, and says so.
  const data = isError && Date.now() - dataUpdatedAt > KEEP_MS ? undefined : latest;
  const now = isError ? Date.now() : (data?.nowMs ?? 0);
  const top = data?.checked
    ? data.reports.filter((r) => r.kind === "collision" && now - r.atMs <= RECENT_MS).slice(0, 2)
    : [];
  const line = isLoading
    ? "Checking police reports…"
    : data
      ? `${trafficHeadline({ ...data, nowMs: now })}${isError ? " Couldn’t update." : ""}`
      : "Can’t get police reports right now. That doesn’t mean the roads are clear.";
  return (
    <Link to="/traffic" className={`nh-card block px-4 py-3 ${className}`}>
      <span className="flex items-center gap-3">
        <TrafficCone
          aria-hidden="true"
          className={`size-5 shrink-0 ${top.length ? "text-destructive" : "text-muted-foreground"}`}
        />
        <span className="min-w-0 flex-1">
          <span className="block text-base font-bold text-foreground">Traffic right now</span>
          <span className="block text-sm text-muted-foreground">{line}</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      </span>
      {data && top.length > 0 ? (
        <span className="mt-2 block border-t border-white/10 pt-2">
          {top.map((r) => (
            <span key={r.id} className="flex items-baseline justify-between gap-3 py-0.5">
              <span className="min-w-0 truncate text-sm font-semibold text-foreground">
                {r.place}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">{ago(r.atMs, now)}</span>
            </span>
          ))}
        </span>
      ) : null}
    </Link>
  );
}
