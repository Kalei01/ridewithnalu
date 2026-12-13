import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bus, Car, ChevronRight, TrainFront } from "lucide-react";
import { tripHref, type GuideDestination } from "@/components/guides/destinations";
import { formatDriveMinutes } from "@/lib/drive/traffic-summary";
import { sampleAgeMinutes, sampleIsCurrent, type LiveSample } from "@/lib/home/live-sample";

/** Tallest state (pick + park-and-ride note), so the answer arriving never moves what is below. */
const CARD_MIN_HEIGHT = "min-h-[30.5rem]";
const ICONS = { drive: Car, skyline: TrainFront, bus: Bus } as const;
const TITLES = { drive: "Drive", skyline: "Skyline", bus: "Bus" } as const;

/** The sample is read by the server (one shared check, at most every 15 minutes); this just asks for it. */
function useLiveSample(enabled: boolean) {
  return useQuery({
    queryKey: ["home-sample"],
    enabled,
    queryFn: async () => {
      const response = await fetch("/api/public/home-sample", {
        headers: { accept: "application/json" },
      });
      if (!response.ok) throw new Error(`home-sample ${response.status}`);
      return (await response.json()) as LiveSample;
    },
    staleTime: 5 * 60_000,
    // Cheap: the server hands back its shared answer, and checks again only when that is 15 minutes old.
    refetchInterval: 5 * 60_000,
    refetchIntervalInBackground: false,
    retry: 0,
  });
}

function useTick(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(timer);
  }, [ms]);
  return now;
}

const agoText = (minutes: number) =>
  minutes < 1 ? "Checked just now" : `Checked ${minutes} min ago`;

/**
 * A real Nalu answer, shown instead of described: the pick and its one reason from the central
 * verdict, with drive, Skyline and bus times side by side. Reusable (home now, guides later).
 * Honest by construction: it says how old the check is, hides itself when the check is over 15
 * minutes old or fails, and never names a pick when the drive time is only a fallback estimate.
 * Tapping it opens the app on that trip.
 */
export function LiveSampleCard({
  destination,
  refTag,
  className = "",
  onOpen,
  heading = "Live answer · Kapolei → Downtown",
  intro,
  parkRideNote,
}: {
  /** Where the tap goes (the planner starts from the rider's own location). */
  destination: GuideDestination;
  /** Funnel tag, e.g. "home-sample". */
  refTag: string;
  className?: string;
  onOpen?: () => void;
  /** Card heading; guides use their own wording. */
  heading?: string;
  /** Optional one-line lead under the heading (guides: why this trip matters to the page). */
  intro?: string;
  /** Shown only when the planner's Skyline row includes a drive to the station. */
  parkRideNote?: string;
}) {
  // Asked for after the page has rendered, so it can never slow the first paint.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const { data, isLoading } = useLiveSample(ready);
  const now = useTick(30_000);

  const shown = data && sampleIsCurrent(data, now) ? data : null;
  const failed = ready && !isLoading && !shown;
  // With no answer: if the card's spot is already on screen keep the space (one calm line);
  // if it is still below the screen, collapse quietly. null = not decided yet.
  const spacer = useRef<HTMLDivElement>(null);
  const [keepSpace, setKeepSpace] = useState<boolean | null>(null);
  useEffect(() => {
    if (!failed) return setKeepSpace(null);
    const top = spacer.current?.getBoundingClientRect().top;
    setKeepSpace(top !== undefined && top < window.innerHeight);
  }, [failed]);
  const href = tripHref(destination, { ref: refTag, when: "now" });
  if (!shown) {
    // Reserve the card's height while the first answer loads so nothing below it jumps.
    if (!failed || keepSpace === null)
      return (
        <div
          ref={spacer}
          aria-hidden="true"
          className={`nh-card ${CARD_MIN_HEIGHT} ${className}`}
        />
      );
    return keepSpace ? (
      <a
        href={href}
        onClick={onOpen}
        className={`nh-card block ${CARD_MIN_HEIGHT} px-4 py-4 text-base leading-6 text-muted-foreground ${className}`}
      >
        Live example isn’t available right now. Try your own trip below.
        <span className="mt-3 flex min-h-11 items-center gap-1 font-semibold text-primary">
          Open this trip in Nalu
          <ChevronRight aria-hidden="true" className="size-4" />
        </span>
      </a>
    ) : null;
  }

  const confident = shown.pick !== null;
  return (
    <a
      href={href}
      onClick={onOpen}
      className={`nh-card nh-fade-in block ${CARD_MIN_HEIGHT} px-4 py-4 transition active:scale-[0.99] ${className}`}
      aria-label={`Live example, ${shown.from} to ${shown.to}. Open this trip in Nalu.`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-muted-foreground">
          <span className="nh-live-dot" aria-hidden="true" />
          {heading}
        </h2>
      </div>
      {intro ? <p className="mt-1 text-sm leading-5 text-muted-foreground">{intro}</p> : null}
      <p className="mt-0.5 text-xs text-muted-foreground">
        {agoText(sampleAgeMinutes(shown, now))}
      </p>

      {confident ? (
        <p className="mt-3 text-lg font-black leading-6">
          Nalu says: {TITLES[shown.pick as keyof typeof TITLES]}
          {shown.reason ? (
            <span className="mt-0.5 block text-base font-medium leading-6 text-muted-foreground">
              {shown.reason}
            </span>
          ) : null}
        </p>
      ) : (
        <p className="mt-3 text-base leading-6 text-muted-foreground">
          {shown.driveSource === "mapbox" || shown.rows.some((r) => r.empty === "unchecked")
            ? "Traffic data is thin right now, so Nalu won’t pick."
            : `${(shown.reason ?? "Too close to call right now").replace(/[.\s]+$/, "")}. Here is how they compare.`}
        </p>
      )}

      <ul className="mt-3 grid gap-1.5">
        {shown.rows.map((row) => {
          const Icon = ICONS[row.key];
          const isPick = shown.pick === row.key;
          return (
            <li
              key={row.key}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3 ${
                isPick ? "bg-[var(--color-recommended)]/12" : "bg-white/[0.04]"
              }`}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
              <span className="flex-1 text-base font-bold">
                {row.withCar ? "Drive + " : ""}
                {TITLES[row.key]}
                {row.withBus ? " + bus" : ""}
              </span>
              <span className="text-base font-bold tabular-nums">
                {row.minutes !== null
                  ? formatDriveMinutes(row.minutes)
                  : row.empty === "unchecked"
                    ? "Can’t check"
                    : "No trip now"}
              </span>
            </li>
          );
        })}
      </ul>
      {parkRideNote && shown.rows.some((row) => row.key === "skyline" && row.withCar) ? (
        <p className="mt-2 text-sm leading-5 text-muted-foreground">{parkRideNote}</p>
      ) : null}
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        Drive is live road time (parking not included). Skyline and bus follow the timetable.
      </p>
      <p className="mt-2 flex min-h-11 items-center gap-1 text-base font-semibold text-primary">
        Open this trip in Nalu
        <ChevronRight aria-hidden="true" className="size-4" />
      </p>
    </a>
  );
}
