import { Link, createFileRoute } from "@tanstack/react-router";
import { LegalFooter } from "@/components/LegalFooter";
import { expiryLabel, useDataExpiry } from "@/components/commute/DataExpiry";
import { SITE_URL } from "@/lib/site";

export const Route = createFileRoute("/how-nalu-works")({
  head: () => ({
    meta: [
      { title: "How Nalu works: sources and what a verdict means | Nalu" },
      {
        name: "description",
        content:
          "Where Nalu's Oʻahu commute answers come from: TomTom live traffic, TheBus and Skyline timetables, HDOT roadwork and weather, what a verdict means and what happens to your location.",
      },
      { name: "robots", content: "index,follow" },
    ],
    links: [{ rel: "canonical", href: SITE_URL + "/how-nalu-works" }],
  }),
  component: HowNaluWorksPage,
});

/** Where each part of an answer comes from. Keep in step with the code; every line is checkable. */
const SOURCES = [
  [
    "Driving time and traffic",
    "TomTom live traffic gives the road time for your trip right now, and TomTom incidents add crashes and closures on your route. If TomTom can't answer, Nalu falls back to a Mapbox route estimate and says so.",
  ],
  [
    "TheBus and Skyline",
    "The official TheBus timetable (GTFS) for buses and Skyline: stations, trips, walking between stops and transfers. Live bus positions are used where TheBus provides them.",
  ],
  [
    "Roadwork",
    "Planned lane closures from the Hawaiʻi Department of Transportation (HDOT). These are scheduled work, not live traffic, so Nalu keeps them apart from incidents.",
  ],
  [
    "Weather",
    "National Weather Service forecasts and alerts, used when weather bears on the choice.",
  ],
] as const;

function HowNaluWorksPage() {
  const expiry = useDataExpiry();
  return (
    <main className="min-h-[100dvh] bg-background text-foreground">
      <div className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8">
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Nalu</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight">How Nalu works</h1>
          <p className="mt-3 text-base leading-7 text-muted-foreground">
            Nalu answers one question for Oʻahu: drive, TheBus or Skyline, and when to leave. Here is
            what it checks, what its answers mean and what happens to your location.
          </p>
        </header>

        <div className="mt-10 space-y-8 text-base leading-7 text-muted-foreground">
          <section aria-labelledby="sources">
            <h2 id="sources" className="text-xl font-bold text-foreground">
              Where the information comes from
            </h2>
            <dl className="mt-3 grid gap-4">
              {SOURCES.map(([name, body]) => (
                <div key={name}>
                  <dt className="font-semibold text-foreground">{name}</dt>
                  <dd className="mt-1">{body}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4">
              {expiry
                ? `The TheBus timetable Nalu is using runs through ${expiryLabel(expiry.expiresOn)}; Nalu warns when it is close to ending.`
                : "Nalu reads the end date of the TheBus timetable it has loaded, warns when it is close to ending."}{" "}
              Every answer shows how old its check is and where it came from.
            </p>
          </section>

          <section aria-labelledby="verdict">
            <h2 id="verdict" className="text-xl font-bold text-foreground">
              What a verdict means
            </h2>
            <p className="mt-2">
              Nalu puts the drive and the transit trip on the same footing, door to door as far as
              the data goes, and picks the one that gets you there sooner, with the reason. When
              they are within a few minutes, it says it is close instead of picking. When the data
              is thin or old, it says so and won&apos;t guess. Driving times are live road time;
              parking isn&apos;t included. Traffic and buses change after you leave, so treat a
              verdict as a strong guide, not a guarantee.
            </p>
          </section>

          <section aria-labelledby="location">
            <h2 id="location" className="text-xl font-bold text-foreground">
              What happens to your location
            </h2>
            <ul className="mt-2 list-disc space-y-2 pl-5">
              <li>
                When you ask for a trip, your start and destination go to the services that work out
                the answer, such as TomTom for the drive. They are used for that answer.
              </li>
              <li>
                Places you save stay on your phone unless you sign in, then they sync to your
                account so they follow you to another phone.
              </li>
              <li>
                If you turn on a time-to-leave alert, Nalu stores the two ends of that trip rounded
                to about one block, with the arrival time and days, so it can notify you. Turning
                the alert off deletes it.
              </li>
              <li>
                Nalu&apos;s visit counts are anonymous daily totals with no place, route or account.
              </li>
            </ul>
            <p className="mt-3">
              The full detail is in the{" "}
              <Link to="/privacy" className="font-semibold text-primary underline underline-offset-4">
                privacy policy
              </Link>
              . To see how Nalu compares with other apps, read{" "}
              <Link
                to="/guides/nalu-vs-google-maps"
                className="font-semibold text-primary underline underline-offset-4"
              >
                Nalu compared with Google Maps and Apple Maps
              </Link>
              .
            </p>
          </section>
        </div>

        <Link
          to="/"
          className="mt-10 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 text-base font-bold text-primary-foreground"
        >
          Plan my trip
        </Link>

        <LegalFooter />
      </div>
    </main>
  );
}
