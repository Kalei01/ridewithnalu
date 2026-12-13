import type { HdotScheduledClosure } from "@/lib/hdot-lane-closures.functions";
import { formatDriveMinutes } from "@/lib/drive/traffic-summary";
import { hdotRoadName } from "@/lib/hdot-road-names";
import { tidyClosure } from "@/lib/roadwork";

type Props = {
  scheduledClosures?: HdotScheduledClosure[];
  variant?: "browse" | "commute";
  liveDriveMinutes?: number | null;
  delayMinutes?: number | null;
};

function humanSchedule(value: string) {
  return value.replace(/^\s*(?:on|from)\s+/i, "").replace(/\s+the following morning/gi, "").replace(/\s+the following day/gi, "").replace(/\s+on the evening of/gi, "").replace(/\s+/g, " ").trim();
}

/** "Moanalua Freeway (H-201)", with the code in smaller, quieter text. */
function RoadName({ route }: { route: string }) {
  const { name, code } = hdotRoadName(route);
  return (
    <>
      {name}
      {code ? " " : null}
      {code ? <span className="text-[0.8em] font-normal text-muted-foreground">({code})</span> : null}
    </>
  );
}

function directionLabel(value: string | null) {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function trafficLabel(delayMinutes: number | null | undefined) {
  if (delayMinutes == null) return "Live traffic";
  if (delayMinutes >= 8) return "Heavy";
  if (delayMinutes >= 3) return "Moderate";
  return "Light";
}

export function HdotRoadworkNotice({
  scheduledClosures = [],
  variant = "commute",
  liveDriveMinutes = null,
  delayMinutes = null,
}: Props) {
  const scheduled = scheduledClosures.slice(0, 2);
  if (!scheduled.length) return null;

  if (variant === "browse") {
    const primary = scheduled[0];
    if (!primary) return null;
    return (
      <aside className="mt-3 rounded-xl border border-border/60 bg-background/50 px-3.5 py-3" aria-label="Scheduled roadwork">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 text-sm" aria-hidden="true">🛠️</span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-foreground">Scheduled roadwork tonight</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              <RoadName route={primary.route} /> {directionLabel(primary.direction)} · {primary.laneSummary}
            </p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{humanSchedule(primary.schedule)}</p>
          </div>
        </div>
      </aside>
    );
  }

  // "On your route" only for closures whose location was matched to the trip's own stretch.
  const confirmed = scheduled.every((closure) => closure.routeMatch === "confirmed");
  const heading = confirmed ? "Scheduled roadwork on your route" : "Scheduled roadwork on your road";
  return (
    <aside className="mt-4 rounded-2xl border border-border/60 bg-background/45 px-4 py-4" aria-label={heading}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-warning/12 text-sm" aria-hidden="true">🛠️</span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{heading}</p>
          <div className="mt-2 space-y-3">
            {scheduled.map((closure, index) => {
              const tidy = tidyClosure(closure);
              return (
                <div key={closure.route + "-" + closure.location + "-" + index}>
                  <p className="text-sm font-bold leading-5 text-foreground">
                    <RoadName route={closure.route} /> {closure.direction ? directionLabel(closure.direction) + " — " : "— "}{tidy.place ?? tidy.what}
                  </p>
                  {tidy.place ? <p className="mt-0.5 text-xs leading-4 text-foreground">{tidy.what}</p> : null}
                  <p className="mt-1 text-xs font-semibold text-warning">
                    {tidy.lanes} ·{" "}
                    {closure.schedule && !/^see hdot/i.test(closure.schedule)
                      ? humanSchedule(closure.schedule)
                      : tidy.when}
                  </p>
                  {tidy.why ? <p className="mt-1 text-xs leading-4 text-muted-foreground">{tidy.why}</p> : null}
                  {tidy.link ? (
                    <a className="mt-1 inline-block text-xs font-semibold text-primary underline-offset-2 hover:underline" href={tidy.link} target="_blank" rel="noreferrer">Project details →</a>
                  ) : null}
                </div>
              );
            })}
          </div>
          {!confirmed && (
            <p className="mt-3 text-xs leading-4 text-muted-foreground">
              Same road as your trip. Check the stretch named above: it may not be on your part of it.
            </p>
          )}
          {liveDriveMinutes != null && (
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border/60 pt-3">
              <div className="rounded-xl bg-muted/35 px-3 py-2.5">
                <p className="text-xs font-medium text-muted-foreground">Your live drive time</p>
                <p className="mt-0.5 text-base font-bold tabular-nums text-foreground">{formatDriveMinutes(liveDriveMinutes)}</p>
              </div>
              <div className="rounded-xl bg-muted/35 px-3 py-2.5">
                <p className="text-xs font-medium text-muted-foreground">Live traffic</p>
                <p className="mt-0.5 text-base font-bold text-foreground">{trafficLabel(delayMinutes)}</p>
              </div>
            </div>
          )}
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">Official Hawaiʻi DOT</span>
            <a className="text-xs font-semibold text-primary underline-offset-2 hover:underline" href="https://hidot.hawaii.gov/highways/roadwork/oahu/" target="_blank" rel="noreferrer">HDOT schedule →</a>
          </div>
        </div>
      </div>
    </aside>
  );
}