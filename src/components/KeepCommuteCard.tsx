import { useEffect, useState } from "react";
import { Bookmark, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InstallNaluCard } from "@/components/InstallNaluCard";
import {
  INSTALL_DISMISSED_KEY,
  SAVE_DISMISSED_KEY,
  canOfferInstall,
  canOfferSave,
  countVisit,
  isInstalledApp,
  markDismissed,
  pickKeepPrompt,
  placesWithCommute,
  readDismissedAt,
  startLabel,
  type StartInfo,
} from "@/lib/keep-prompts";
import { activeRegion } from "@/lib/region";
import type { SavedPlace } from "@/lib/places/saved-places";

type Point = { lat: number | null; lon: number | null };

/**
 * One calm "keep this" prompt below the first answer. Either "Make this your
 * commute?" (saves the trip's start as Home and its destination as Work, exact
 * coordinates, only when neither exists) or, on a later visit, the Home Screen
 * suggestion. Never both, never before the answer, never overwrites a saved place.
 */
export function KeepCommuteCard({
  places,
  from,
  to,
  destinationName,
  start: startInfo,
  destIsTappedStop,
  placesSyncReady,
  reversed,
  answerReady,
  tripUnderWay,
  persistPlaces,
}: {
  places: SavedPlace[];
  from: Point;
  to: Point;
  destinationName: string;
  start: StartInfo;
  destIsTappedStop: boolean;
  placesSyncReady: boolean;
  reversed: boolean;
  answerReady: boolean;
  tripUnderWay: boolean;
  persistPlaces: (next: SavedPlace[]) => void;
}) {
  // Read on the client only, once: dismissals and visit count never change mid-screen.
  const [facts, setFacts] = useState<{
    visits: number;
    installed: boolean;
    saveDismissedAt: number;
    installDismissedAt: number;
  } | null>(null);
  const [phase, setPhase] = useState<"offer" | "saved" | "dismissed">("offer");
  const [fading, setFading] = useState(false);

  // The confirmation is a passing note: it fades out after about 6 seconds.
  useEffect(() => {
    if (phase !== "saved") return;
    const fade = window.setTimeout(() => setFading(true), 5600);
    const gone = window.setTimeout(() => setPhase("dismissed"), 6000);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(gone);
    };
  }, [phase]);

  useEffect(() => {
    const installed = isInstalledApp();
    setFacts({
      visits: installed ? 0 : countVisit(),
      installed,
      saveDismissedAt: readDismissedAt(SAVE_DISMISSED_KEY),
      installDismissedAt: readDismissedAt(INSTALL_DISMISSED_KEY),
    });
  }, []);

  if (!facts || phase === "dismissed") return null;
  const now = Date.now();

  if (phase === "saved") {
    return (
      <section
        aria-label="Commute saved"
        role="status"
        className={`mt-3 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm leading-6 transition-opacity duration-300 motion-reduce:transition-none ${fading ? "opacity-0" : "opacity-100"}`}
      >
        <p className="text-foreground">
          <span className="font-semibold">Saved as your commute.</span>{" "}
          {activeRegion().hasTransit
            ? "Want a nudge when it's time to leave?"
            : "Home and Work are ready for next time."}
        </p>
      </section>
    );
  }

  const pick = pickKeepPrompt({
    answerReady,
    tripUnderWay,
    save: canOfferSave({
      places,
      from,
      to,
      reversed,
      start: startInfo,
      destIsTappedStop,
      placesSyncReady,
      dismissedAt: facts.saveDismissedAt,
      now,
    }),
    install: canOfferInstall({
      visits: facts.visits,
      installed: facts.installed,
      dismissedAt: facts.installDismissedAt,
      now,
    }),
  });
  if (pick === "install") return <InstallNaluCard />;
  if (
    pick !== "save" ||
    from.lat === null ||
    from.lon === null ||
    to.lat === null ||
    to.lon === null
  )
    return null;

  const shown = startLabel(startInfo);
  if (!shown) return null;
  const destName = destinationName.trim() || "your destination";
  const start = { lat: from.lat, lon: from.lon, ...(shown.gps ? {} : { name: shown.label }) };
  const end = { lat: to.lat, lon: to.lon, name: destName, address: destName };

  return (
    <section
      aria-label="Save this trip as your commute"
      className="relative mt-3 rounded-lg border border-primary/30 bg-primary/10 p-4 pr-12 animate-in fade-in duration-200 motion-reduce:animate-none"
    >
      <button
        type="button"
        onClick={() => {
          markDismissed(SAVE_DISMISSED_KEY);
          setPhase("dismissed");
        }}
        aria-label="Not now"
        className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
      >
        <X className="size-4" />
      </button>
      <p className="text-base font-semibold text-foreground">Save this trip as your commute?</p>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">
        <span className="font-medium text-foreground">Home:</span> {shown.label}
        {" · "}
        <span className="font-medium text-foreground">Work:</span> {destName}
      </p>
      <Button
        type="button"
        className="mt-3 h-11 gap-2"
        onClick={() => {
          const next = placesWithCommute(places, start, end);
          if (!next) return;
          persistPlaces(next);
          setPhase("saved");
        }}
      >
        <Bookmark className="size-4" aria-hidden /> Save as my commute
      </Button>
    </section>
  );
}
