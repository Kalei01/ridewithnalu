import { RiderNote } from "@/components/RiderNote";
import { markWelcomeSeen } from "@/lib/welcome-seen";
import { ALA_MOANA, DOWNTOWN, HNL_AIRPORT, UH_MANOA, WAIKIKI, tripHref } from "./destinations";

// Short labels keep each choice on one line on a phone; the full place name goes in the link.
const PLACES = [
  { place: DOWNTOWN, label: "Downtown" },
  { place: ALA_MOANA, label: "Ala Moana" },
  { place: WAIKIKI, label: "Waikīkī" },
  { place: UH_MANOA, label: "UH Mānoa" },
  { place: HNL_AIRPORT, label: "Airport" },
];

/**
 * A one-tap next step for guides whose readers came for a single fact (when the train
 * runs, where to park) and have no fixed destination: pick where you are headed and
 * Nalu opens on that trip as Leave now. Plain links, so they work before any script
 * loads. `refTag` tells the funnel which guide sent the visitor.
 */
export function TripCheckPanel({
  heading,
  children,
  refTag,
}: {
  heading: string;
  children: string;
  refTag: string;
}) {
  const chip =
    "flex min-h-12 items-center justify-center rounded-xl border border-border bg-background/60 px-3 text-center text-base font-semibold text-foreground transition-colors hover:bg-accent";
  return (
    <section
      aria-labelledby={`trip-check-${refTag}`}
      className="rounded-2xl border border-border bg-card/60 p-5 sm:p-6"
    >
      <h2 id={`trip-check-${refTag}`} className="text-xl font-bold">
        {heading}
      </h2>
      <p className="mt-1 text-base leading-7 text-muted-foreground">{children}</p>
      <RiderNote className="mt-4" />
      <ul className="mt-4 grid grid-cols-2 gap-2">
        {PLACES.map(({ place, label }) => (
          <li key={place.name} className="contents">
            <a
              href={tripHref(place, { ref: refTag, when: "now" })}
              aria-label={`Check a trip to ${place.name}`}
              onClick={markWelcomeSeen}
              className={chip}
            >
              {label}
            </a>
          </li>
        ))}
        <li className="contents">
          <a
            href={`/?ref=${refTag}`}
            onClick={markWelcomeSeen}
            className="liquid-primary-action flex min-h-12 items-center justify-center rounded-xl px-3 text-center text-base font-bold"
          >
            Somewhere else
          </a>
        </li>
      </ul>
    </section>
  );
}
