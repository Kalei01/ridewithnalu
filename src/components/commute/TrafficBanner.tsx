import { Link } from "@tanstack/react-router";
import { ChevronRight, MapPin, TrafficCone } from "lucide-react";
import { RoadworkTile } from "@/components/commute/RoadworkTile";
import { useTrafficNow } from "@/components/commute/use-traffic-now";
import { focusTrafficReport } from "@/lib/map-focus";
import {
  RECENT_MS,
  ago,
  byNearest,
  clock,
  milesBetween,
  trafficHeadline,
  type TrafficReport,
} from "@/lib/traffic-view";

/** Older than this looks dimmer: it may well be cleared. */
const OLD_MS = 60 * 60_000;
/** A distance is only worth saying for a spot placed within about a block. */
const PLACED_WITHIN_M = 300;

type Point = { lat: number; lon: number };

function distance(r: TrafficReport, near: Point | null) {
  if (!near || !r.spot || r.spot.radiusM > PLACED_WITHIN_M) return null;
  const miles = milesBetween(near, r.spot);
  if (miles < 0.2) return "right by you";
  return `${r.spot.exact ? "" : "about "}${miles < 10 ? miles.toFixed(1) : Math.round(miles)} mi away`;
}

function Row({
  r,
  now,
  near,
  onMap,
}: {
  r: TrafficReport;
  now: number;
  near: Point | null;
  onMap: boolean;
}) {
  const old = now - r.atMs > OLD_MS;
  const details = [
    r.label === "Accident" ? null : r.label.replace("Accident, v", "V"),
    r.near ? `Near ${r.near}` : null,
    distance(r, near),
  ].filter(Boolean);
  const body = (
    <span className="flex w-full gap-3 py-2.5">
      <span
        aria-hidden="true"
        className={`mt-2 size-2.5 shrink-0 rounded-full bg-destructive ${old ? "opacity-50" : ""}`}
      />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span
            className={`min-w-0 flex-auto text-xl font-bold leading-7 ${old ? "text-foreground/70" : "text-foreground"}`}
          >
            {r.place}
          </span>
          <span className="ml-auto whitespace-nowrap text-sm font-semibold text-muted-foreground">
            {ago(r.atMs, now)}
          </span>
        </span>
        {details.length > 0 || r.spot ? (
          <span className="flex items-center justify-between gap-2 text-base text-muted-foreground">
            <span className="min-w-0">{details.join(" · ")}</span>
            {onMap ? (
              <MapPin aria-label="Show on map" className="size-5 shrink-0 text-primary" />
            ) : r.spot ? (
              <ChevronRight aria-label="View report" className="size-5 shrink-0 text-primary" />
            ) : null}
          </span>
        ) : null}
      </span>
    </span>
  );
  // Keep a real list link when the report is out of range or the map isn't ready.
  return (
    <Link
      to="/traffic"
      preload={false}
      className="block min-h-11"
      onClick={(event) => {
        if (
          onMap &&
          event.button === 0 &&
          !event.defaultPrevented &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey &&
          focusTrafficReport(r.id)
        )
          event.preventDefault();
      }}
    >
      {body}
    </Link>
  );
}

/** Browse: police-reported accidents right now, readable at a glance. */
export function TrafficBanner({
  className = "",
  near = null,
  mapIncidentIds,
}: {
  className?: string;
  near?: Point | null;
  mapIncidentIds: ReadonlySet<string>;
}) {
  const { data, isLoading, isError } = useTrafficNow();
  const now = isError ? Date.now() : (data?.nowMs ?? 0);
  const stale = isError || data?.stale === true;
  const accidents = data?.checked
    ? data.reports.filter((r) => r.kind === "collision" && now - r.atMs <= RECENT_MS)
    : [];
  const ordered = near ? byNearest(accidents, near) : accidents;
  // Freeways above, everything else below, the two nearest of each.
  const halves = [
    {
      title: "Freeways",
      none: stale ? "None in the last available reports" : "No freeway accidents reported",
      list: ordered.filter((r) => r.freeway),
    },
    {
      title: "Other roads",
      none: stale ? "None in the last available reports" : "No other road accidents reported",
      list: ordered.filter((r) => !r.freeway),
    },
  ];
  const shown = halves.reduce((n, h) => n + Math.min(2, h.list.length), 0);
  const headline = data
    ? trafficHeadline({ ...data, nowMs: now, stale })
    : "Can’t get police reports right now. That doesn’t mean the roads are clear.";
  const clear = !stale && data?.checked === true && headline.startsWith("No accidents");

  if (accidents.length === 0) {
    // All clear, or unknown: a short two-line strip.
    const quiet = data?.checked === true && !clear && !stale;
    const title = isLoading
      ? "Checking traffic…"
      : clear
        ? "No accidents reported"
        : stale && data?.checked
          ? "Couldn’t update police reports"
          : quiet
            ? "No recent police reports"
            : "Police reports unavailable";
    const detail = isLoading
      ? null
      : clear
        ? "Police reports, last 90 minutes"
        : quiet
          ? "Can’t tell what’s happening now."
          : "That doesn’t mean the roads are clear.";
    return (
      <div className={`nh-card border ${clear ? "border-primary/60" : ""} ${className}`}>
        <Link to="/traffic" className="flex min-h-14 items-center gap-3 px-4 py-3">
          <TrafficCone aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1">
            <span className="block text-base font-bold text-foreground">{title}</span>
            {detail ? <span className="block text-sm text-muted-foreground">{detail}</span> : null}
          </span>
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </Link>
        <RoadworkTile />
      </div>
    );
  }

  return (
    <div
      className={`nh-card border border-destructive/70 shadow-[0_0_28px_-4px_var(--color-destructive)] ${className}`}
    >
      <div className="px-4 pt-3">
        <Link to="/traffic" className="flex items-end justify-between gap-3">
          <span className="min-w-0">
            <span className="flex items-center gap-2.5">
              <TrafficCone aria-hidden="true" className="size-7 shrink-0 text-destructive" />
              <span className="text-4xl font-black leading-none tracking-tight text-foreground">
                {accidents.length} {accidents.length === 1 ? "accident" : "accidents"}
              </span>
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">
              {stale
                ? `Last available police reports · checked ${clock(data!.checkedAtMs)} · couldn’t update`
                : "Police reports, last 90 minutes"}
              {near ? " · nearest first" : ""}
            </span>
          </span>
        </Link>
        {halves.map((half) => (
          <div key={half.title} className="mt-2 border-t-2 border-white/15 pt-2">
            <h2 className="text-sm font-black uppercase tracking-[0.12em] text-foreground">
              {half.title} ({half.list.length})
            </h2>
            {half.list.length === 0 ? (
              <p className="py-2 text-base text-muted-foreground">{half.none}</p>
            ) : (
              <div className="divide-y divide-white/10">
                {half.list.slice(0, 2).map((r) => (
                  <Row key={r.id} r={r} now={now} near={near} onMap={mapIncidentIds.has(r.id)} />
                ))}
              </div>
            )}
          </div>
        ))}
        <Link
          to="/traffic"
          className="flex min-h-11 items-center justify-between gap-2 border-t border-white/10 text-base font-bold text-primary"
        >
          {accidents.length > shown
            ? `${accidents.length - shown} more, and all reports`
            : "All reports"}
          <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
        </Link>
      </div>
      <RoadworkTile />
    </div>
  );
}
