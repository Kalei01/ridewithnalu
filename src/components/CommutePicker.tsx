import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bus, Car, ChevronRight, MapPin, TrainFront } from "lucide-react";
import { WhereToSearch } from "@/components/home/WhereToSearch";
import { formatDriveMinutes } from "@/lib/drive/traffic-summary";
import { honoluluParts } from "@/lib/commute-formatting";
import { isSamePlace } from "@/lib/link-trip";
import {
  PICKER_AREAS,
  PICKER_DESTINATIONS,
  areaById,
  destinationById,
  pickerHref,
  type CommuteNowResponse,
} from "@/lib/home/commute-picker";
import { inSampleHours, sampleAgeMinutes, sampleIsCurrent } from "@/lib/home/live-sample";

/** Only the idle card's height is reserved; an answer may grow the card after the visitor's own tap. */
const BODY_MIN_HEIGHT = "min-h-[4.5rem]";
const ELSE = "else";
const OPEN_BUTTON =
  "mt-3 inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-full bg-primary px-5 text-base font-bold text-primary-foreground transition active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100";
const ICONS = { drive: Car, skyline: TrainFront, bus: Bus } as const;
const TITLES = { drive: "Drive", skyline: "Skyline", bus: "Bus" } as const;
const GPS = "gps";

/** The pair's answer comes from the server's shared 15-minute cache; this only asks for it. */
function usePairAnswer(from: string | null, to: string | null) {
  return useQuery({
    queryKey: ["commute-now", from, to],
    enabled: Boolean(from && to && from !== GPS),
    queryFn: async () => {
      const response = await fetch(
        `/api/public/commute-now?from=${encodeURIComponent(from ?? "")}&to=${encodeURIComponent(to ?? "")}`,
        { headers: { accept: "application/json" } },
      );
      if (!response.ok) throw new Error(`commute-now ${response.status}`);
      return (await response.json()) as CommuteNowResponse;
    },
    staleTime: 5 * 60_000,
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

const chipClass = (selected: boolean) =>
  `flex min-h-11 shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-base font-semibold ring-1 transition active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 ${
    selected
      ? "bg-primary text-primary-foreground ring-primary"
      : "bg-white/[0.05] text-foreground ring-border hover:bg-white/[0.09]"
  }`;

/** A calm line with the way forward, shown whenever there is no answer to show. */
function Fallback({
  children,
  href,
  onOpen,
}: {
  children: string;
  href: string | null;
  onOpen?: (() => void) | undefined;
}) {
  return (
    <div>
      <p className="text-base leading-6 text-muted-foreground">{children}</p>
      {href ? (
        <a href={href} onClick={onOpen} className={OPEN_BUTTON}>
          Open in Nalu
          <ChevronRight aria-hidden="true" className="size-4" />
        </a>
      ) : null}
    </div>
  );
}

/**
 * "Your commute, right now": two taps (where you are, where you are going) give the visitor their own
 * live answer in place, from the same central verdict the app uses. Nothing is preselected and
 * nothing is checked until both are tapped. Honest by construction: the answer says how old it is,
 * is hidden once past 15 minutes, and never names a pick on a fallback drive time or an unchecked way.
 * "Use my location" never asks for location here: it hands the trip to the app, which plans from the
 * rider's own spot. Generic areas are never offered as a saved Home or Work.
 */
export function CommutePicker({
  refTag,
  suggestedDestination,
  className = "",
  onOpen,
  parkRideNote,
}: {
  /** Funnel tag on "Open in Nalu": picker-home, picker-guide-hours, picker-guide-parking. */
  refTag: string;
  /** A guide's natural destination: highlighted as a suggestion, never chosen for the visitor. */
  suggestedDestination?: string;
  className?: string;
  onOpen?: (() => void) | undefined;
  /** Shown only when the planner's Skyline row includes a drive to the station. */
  parkRideNote?: string;
}) {
  const [fromId, setFromId] = useState<string | null>(null);
  const [toId, setToId] = useState<string | null>(null);
  const area = areaById(fromId);
  const destination = destinationById(toId);
  const gps = fromId === GPS;
  const sameSpot = Boolean(area && destination && isSamePlace(area, destination));

  const ready = Boolean(area && destination && !sameSpot);
  // Hours are read after hydration only (never at render), so the server and phone markup agree.
  const [hoursOpen, setHoursOpen] = useState(true);
  useEffect(() => setHoursOpen(inSampleHours(honoluluParts(new Date()).hour)), [fromId, toId]);
  const answer = usePairAnswer(
    ready && hoursOpen ? fromId : null,
    ready && hoursOpen ? toId : null,
  );
  const now = useTick(30_000);

  const href = destination ? pickerHref(gps ? null : area, destination, refTag) : null;
  const sample = answer.data?.state === "ok" ? answer.data.sample : null;
  const shown = sample && sampleIsCurrent(sample, now) ? sample : null;
  const closed = ready && (!hoursOpen || answer.data?.state === "closed");

  let body: React.ReactNode;
  if (toId === ELSE) {
    body = (
      <div>
        <WhereToSearch />
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          Nalu plans from where you are.
        </p>
      </div>
    );
  } else if (!destination || (!area && !gps)) {
    body = (
      <p className="text-base leading-6 text-muted-foreground">
        Tap where you are and where you’re going. Nalu checks drive, TheBus and Skyline live.
      </p>
    );
  } else if (gps) {
    body = (
      <Fallback href={href} onOpen={onOpen}>
        Nalu will use your location and check drive, TheBus and Skyline live for your trip.
      </Fallback>
    );
  } else if (sameSpot) {
    body = (
      <p className="text-base leading-6 text-muted-foreground">
        Those are the same spot. Pick a different one.
      </p>
    );
  } else if (closed) {
    body = (
      <Fallback href={href} onOpen={onOpen}>
        Nalu’s quick check pauses 9 PM–5 AM. Open in Nalu for your trip and the schedule.
      </Fallback>
    );
  } else if (answer.isLoading) {
    body = (
      <div aria-busy="true" role="status">
        <p className="text-sm text-muted-foreground">Checking drive, TheBus and Skyline…</p>
        <ul className="mt-3 grid gap-1.5" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className="min-h-11 rounded-xl bg-white/[0.04] motion-safe:animate-pulse" />
          ))}
        </ul>
      </div>
    );
  } else if (!shown) {
    body = (
      <Fallback href={href} onOpen={onOpen}>
        {answer.isError || answer.data?.state !== "ok"
          ? "Nalu can’t check that trip live right now. Open it in Nalu for your answer."
          : "That check is out of date. Open it in Nalu for a fresh answer."}
      </Fallback>
    );
  } else {
    const confident = shown.pick !== null;
    body = (
      <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
        <p className="text-xs text-muted-foreground">
          {shown.from} → {shown.to} · {agoText(sampleAgeMinutes(shown, now))}
        </p>
        {area ? (
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            From {area.spot}, standing in for your area. Open in Nalu for your own start.
          </p>
        ) : null}
        {confident ? (
          <p className="mt-2 text-lg font-black leading-6">
            Nalu says: {TITLES[shown.pick as keyof typeof TITLES]}
            {shown.reason ? (
              <span className="mt-0.5 block text-base font-medium leading-6 text-muted-foreground">
                {shown.reason}
              </span>
            ) : null}
          </p>
        ) : (
          <p className="mt-2 text-base leading-6 text-muted-foreground">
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
        {href ? (
          <a href={href} onClick={onOpen} className={OPEN_BUTTON}>
            Open in Nalu
            <ChevronRight aria-hidden="true" className="size-4" />
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <section
      className={`nh-card min-w-0 px-4 py-4 ${className}`}
      aria-labelledby="commute-picker-title"
    >
      <h2
        id="commute-picker-title"
        className="text-2xl font-black leading-tight tracking-tight sm:text-3xl"
      >
        Where are you? Where are you going?
      </h2>

      <p id="picker-from" className="mt-4 text-sm font-semibold text-muted-foreground">
        I’m at
      </p>
      <div
        role="group"
        aria-labelledby="picker-from"
        className="-mx-4 mt-1.5 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          aria-pressed={gps}
          onClick={() => setFromId(GPS)}
          className={chipClass(gps)}
        >
          <MapPin aria-hidden="true" className="size-4" />
          Use my location
        </button>
        {PICKER_AREAS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={fromId === item.id}
            onClick={() => setFromId(item.id)}
            className={chipClass(fromId === item.id)}
            title={item.spot}
          >
            {item.label}
          </button>
        ))}
      </div>
      <p className="mt-1 min-h-4 text-xs leading-4 text-muted-foreground">
        {area && area.spot !== area.label ? `Starting at ${area.spot}` : ""}
      </p>

      <p id="picker-to" className="mt-3 text-sm font-semibold text-muted-foreground">
        Going to
      </p>
      <div
        role="group"
        aria-labelledby="picker-to"
        className="-mx-4 mt-1.5 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {PICKER_DESTINATIONS.map((item) => {
          const suggested = suggestedDestination === item.id && toId !== item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={toId === item.id}
              onClick={() => setToId(item.id)}
              className={`${chipClass(toId === item.id)} ${suggested ? "ring-2 ring-primary" : ""}`}
            >
              {item.label}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={toId === ELSE}
          onClick={() => setToId(ELSE)}
          className={chipClass(toId === ELSE)}
        >
          Somewhere else…
        </button>
      </div>

      <div className={`mt-4 ${BODY_MIN_HEIGHT}`} aria-live="polite">
        {body}
      </div>
    </section>
  );
}
