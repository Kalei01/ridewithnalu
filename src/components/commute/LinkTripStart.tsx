import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bus, Car, TrainFront } from "lucide-react";
import { SampleAnswer } from "@/components/home/SampleAnswer";
import { Waves } from "@/components/home/Waves";
import type { LiveSample } from "@/lib/home/live-sample";
import { Input } from "@/components/ui/input";
import { searchPlaces } from "@/lib/geocode.functions";
import { SLOW_LOCATION_MS, START_PICKS, type StartPick } from "@/lib/link-trip";
import { activeRegion } from "@/lib/region";

/**
 * What someone sees right after tapping a trip link, before there is an answer.
 * Nothing is asked of them while Nalu finds where they are: the destination and
 * the three rows are already on screen. If location isn't available they get a
 * plain "Where are you starting?" with quick picks and search, never a dead end.
 */
export function LinkTripStart({
  destination,
  mode,
  onPickStart,
  onChooseStart,
  onRetryLocation,
  preview,
  nowMs,
}: {
  destination: string;
  mode: "locating" | "pick-start";
  /** The commute picker's own answer for this pair, shown while the app's full check runs. */
  preview?: LiveSample | null | undefined;
  /** The screen's ticking clock (ms), so the preview's age updates with it. */
  nowMs: number;
  onPickStart: (place: StartPick) => void;
  /** From the locating screen: skip waiting for location and type a start instead. */
  onChooseStart: () => void;
  /** From the picker: ask for the rider's location again. */
  onRetryLocation?: () => void;
}) {
  return (
    <main className="nh nh-commute nh-pad-x min-h-dvh bg-page-gradient pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] text-foreground">
      <Waves />
      <div className="mx-auto flex w-full max-w-[680px] flex-col">
        <p className="text-sm font-black tracking-tight text-foreground">Nalu</p>
        <section
          className="glass-panel -mx-2 mt-5 rounded-2xl px-5 py-6 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
          aria-labelledby="link-trip-title"
          aria-busy={mode === "locating"}
        >
          <p className="text-xs font-semibold text-muted-foreground">To</p>
          <h1
            id="link-trip-title"
            className="mt-1 text-2xl font-bold leading-tight text-foreground"
          >
            {destination}
          </h1>
          {mode === "locating" ? (
            <Locating onChooseStart={onChooseStart} preview={preview ?? null} nowMs={nowMs} />
          ) : (
            <PickStart onPickStart={onPickStart} onRetryLocation={onRetryLocation} />
          )}
        </section>
      </div>
    </main>
  );
}

const ROWS = [
  { label: "Drive", Icon: Car },
  { label: "Skyline", Icon: TrainFront },
  { label: "Bus", Icon: Bus },
];

function Locating({
  onChooseStart,
  preview,
  nowMs,
}: {
  onChooseStart: () => void;
  preview: LiveSample | null;
  nowMs: number;
}) {
  // After a few seconds of waiting, the way out becomes a clear button.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW_LOCATION_MS);
    return () => window.clearTimeout(timer);
  }, []);
  if (preview)
    return (
      <div role="status" aria-live="polite" className="mt-3">
        <SampleAnswer sample={preview} nowMs={nowMs} />
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          Nalu is running its own full check for your trip now.
        </p>
      </div>
    );
  return (
    <div role="status" aria-live="polite">
      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        Checking Drive, TheBus and Skyline from where you are…
      </p>
      <ul className="mt-4 grid gap-2">
        {ROWS.map(({ label, Icon }) => (
          <li
            key={label}
            className="flex min-h-14 items-center gap-3 rounded-2xl bg-background/40 px-4 ring-1 ring-border"
          >
            <Icon aria-hidden="true" className="size-5 shrink-0 text-recommended" />
            <span className="text-base font-bold text-foreground">{label}</span>
            <span className="ml-auto text-sm text-muted-foreground">Checking…</span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onChooseStart}
        className={
          slow
            ? "mt-4 min-h-12 w-full rounded-2xl border border-border bg-background/40 px-4 text-center text-sm font-bold text-foreground active:bg-recommended/20"
            : "mt-4 min-h-11 w-full text-center text-sm font-semibold text-muted-foreground underline underline-offset-4 active:text-foreground"
        }
      >
        {slow ? "Taking a while? Pick where you\u2019re starting" : "Starting somewhere else?"}
      </button>
    </div>
  );
}

function PickStart({
  onPickStart,
  onRetryLocation,
}: {
  onPickStart: (place: StartPick) => void;
  onRetryLocation?: (() => void) | undefined;
}) {
  const findPlaces = useServerFn(searchPlaces);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);
  const { data: results = [], isFetching } = useQuery({
    queryKey: ["place-search", debounced],
    enabled: debounced.length >= 2,
    staleTime: 5 * 60_000,
    queryFn: async () =>
      (await findPlaces({ data: { query: debounced, region: activeRegion().id } })).results,
  });
  return (
    <div>
      <h2 className="mt-5 text-xl font-bold text-foreground">Where are you starting?</h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">
        Pick a spot or type one, and Nalu does the rest.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {onRetryLocation && (
          <button
            type="button"
            onClick={onRetryLocation}
            className="min-h-11 rounded-full border border-border bg-surface-raised px-4 text-sm font-semibold text-foreground transition duration-[120ms] active:scale-[0.98] active:bg-recommended/20"
          >
            Try my location again
          </button>
        )}
        {START_PICKS.map((pick) => (
          <button
            key={pick.name}
            type="button"
            onClick={() => onPickStart(pick)}
            className="min-h-11 rounded-full border border-border bg-surface-raised px-4 text-sm font-semibold text-foreground transition duration-[120ms] active:scale-[0.98] active:bg-recommended/20"
          >
            {pick.name}
          </button>
        ))}
      </div>
      <Input
        className="mt-4 min-h-12"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search a place or address"
        aria-label="Where are you starting?"
        autoComplete="off"
      />
      <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto" aria-live="polite">
        {isFetching && <li className="px-2 py-2 text-sm text-muted-foreground">Searching…</li>}
        {!isFetching && debounced.length >= 2 && results.length === 0 && (
          <li className="px-2 py-2 text-sm text-muted-foreground">No places found on Oʻahu.</li>
        )}
        {results.map((hit) => (
          <li key={hit.id}>
            <button
              type="button"
              onClick={() =>
                onPickStart({ name: hit.name, address: hit.address, lat: hit.lat, lon: hit.lon })
              }
              className="min-h-11 w-full rounded-md px-3 py-2 text-left active:bg-primary/10"
            >
              <span className="block truncate text-sm font-bold text-foreground">{hit.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{hit.address}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
