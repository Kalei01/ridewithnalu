import { Link, createFileRoute } from "@tanstack/react-router";
import { Bus, CloudSun, Construction, Car } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import "@/components/home/home.css";
import "@/components/guides/skyline-parking.css";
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
const SOURCES: readonly (readonly [LucideIcon, string, string, string])[] = [
  [
    Car,
    "TomTom",
    "Driving time and traffic",
    "Live road time for your trip right now, plus crashes and closures on your route. If TomTom can't answer, Nalu uses a Mapbox route estimate and says so.",
  ],
  [
    Bus,
    "TheBus",
    "Buses and Skyline",
    "TheBus's published timetable data for buses and Skyline: stations, trips, walks between stops and transfers. Live bus positions are used where TheBus provides them.",
  ],
  [
    Construction,
    "HDOT",
    "Roadwork",
    "Planned lane closures from the Hawaiʻi Department of Transportation. They are scheduled work, not live traffic, so Nalu keeps them apart from incidents.",
  ],
  [
    CloudSun,
    "National Weather Service",
    "Weather",
    "Forecasts and alerts, used when weather bears on the choice.",
  ],
];

const CARD = "sg-card p-5";
const H2 = "text-xl font-bold text-foreground";

/** Live traffic + timetables, Nalu compares, one pick with the reason. Inline, currentColor, no motion needed. */
function FlowDiagram() {
  const box = {
    fill: "currentColor",
    fillOpacity: 0.06,
    stroke: "currentColor",
    strokeOpacity: 0.22,
  } as const;
  return (
    <svg
      viewBox="0 0 360 156"
      role="img"
      aria-label="Live traffic and timetables go into Nalu, which compares drive, Skyline and bus and gives one pick with the reason."
      className="h-auto w-full text-foreground motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300"
    >
      <g fontFamily="inherit" fontSize="13" fontWeight="600" fill="currentColor">
        <rect x="1" y="24" width="108" height="40" rx="12" {...box} />
        <text x="55" y="48" textAnchor="middle">
          Live traffic
        </text>
        <rect x="1" y="92" width="108" height="40" rx="12" {...box} />
        <text x="55" y="116" textAnchor="middle">
          Timetables
        </text>

        <path
          d="M109 44c28 0 22 34 50 34M109 112c28 0 22-34 50-34"
          fill="none"
          stroke="var(--nh-car)"
          strokeWidth="1.75"
          strokeLinecap="round"
        />

        <circle
          cx="188"
          cy="78"
          r="30"
          fill="var(--nh-car)"
          fillOpacity="0.14"
          stroke="var(--nh-car)"
          strokeOpacity="0.7"
          strokeWidth="1.5"
        />
        <text x="188" y="76" textAnchor="middle" fontWeight="800">
          Nalu
        </text>
        <text x="188" y="92" textAnchor="middle" fontSize="10.5" fontWeight="500" fillOpacity="0.7">
          compares
        </text>

        <path
          d="M218 78h16"
          fill="none"
          stroke="var(--nh-car)"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="m229 72 6 6-6 6"
          fill="none"
          stroke="var(--nh-car)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <rect
          x="240"
          y="46"
          width="119"
          height="64"
          rx="14"
          fill="var(--color-recommended, #30d158)"
          fillOpacity="0.14"
          stroke="var(--color-recommended, #30d158)"
          strokeOpacity="0.6"
        />
        <text x="299" y="72" textAnchor="middle" fontSize="14" fontWeight="800">
          One pick
        </text>
        <text x="299" y="90" textAnchor="middle" fontSize="11" fontWeight="500" fillOpacity="0.75">
          with the reason
        </text>
      </g>
      <g fontSize="10.5" fill="currentColor" fillOpacity="0.55" textAnchor="middle">
        <text x="299" y="132">
          Drive · Skyline · Bus
        </text>
      </g>
    </svg>
  );
}

function HowNaluWorksPage() {
  const expiry = useDataExpiry();
  return (
    <main className="nh sg min-h-[100dvh] bg-background text-foreground">
      <div className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8">
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Nalu</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight">How Nalu works</h1>
          <p className="mt-3 text-base leading-7 text-muted-foreground">
            Nalu answers one question for Oʻahu: drive, TheBus or Skyline, and when to leave.
          </p>
        </header>

        <div className={`${CARD} mt-6`}>
          <FlowDiagram />
        </div>

        <div className="mt-6 grid gap-4 text-base leading-7 text-muted-foreground">
          <section aria-labelledby="sources" className={CARD}>
            <h2 id="sources" className={H2}>
              Where the information comes from
            </h2>
            <ul className="mt-4 grid gap-4">
              {SOURCES.map(([Icon, name, topic, body]) => (
                <li key={name} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--nh-line)] bg-[var(--nh-card)] text-[var(--nh-car)]">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <div>
                    <p className="font-semibold text-foreground">
                      {name} <span className="font-normal text-muted-foreground">· {topic}</span>
                    </p>
                    <p className="mt-1">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-white/[0.07] pt-4 text-sm leading-6">
              {expiry
                ? `The TheBus timetable Nalu has loaded runs through ${expiryLabel(expiry.expiresOn)}, and Nalu warns when it is close to ending.`
                : "Nalu reads the end date of the TheBus timetable it has loaded and warns when it is close to ending."}{" "}
              Every answer shows how old its check is and where it came from.
            </p>
          </section>

          <section aria-labelledby="verdict" className={CARD}>
            <h2 id="verdict" className={H2}>
              What a verdict means
            </h2>
            <p className="mt-2">
              Nalu puts the drive and the transit trip on the same footing, door to door as far as
              the data goes, and picks the one that gets you there sooner, with the reason. When
              they are within a few minutes, it says it is close instead of picking. When the data
              is thin or old, it says so and won&apos;t guess.
            </p>
            <p className="mt-2">
              Driving times are live road time; parking isn&apos;t included. Traffic and buses
              change after you leave, so treat a verdict as a strong guide, not a guarantee.
            </p>
          </section>

          <section aria-labelledby="location" className={CARD}>
            <h2 id="location" className={H2}>
              What happens to your location
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                When you ask for a trip, your start and destination go to the services that work out
                the answer, such as TomTom for the drive. They are used for that answer.
              </li>
              <li>
                Places you save stay on your phone unless you sign in. Once you do, they sync to
                your account so they follow you to another phone.
              </li>
              <li>
                If you turn on a time-to-leave alert, Nalu stores the two ends of that trip rounded
                to about one block, with the arrival time and days, linked to your phone&apos;s
                notification token, so it can notify you. Turning the alert off deletes it.
              </li>
              <li>
                Visit counts are anonymous daily totals with no place, route or account. Once a day
                Nalu also notes that a phone opened the app, using a random ID with no name or
                location, to count weekly users. Those records are deleted after about four months.
              </li>
            </ul>
            <p className="mt-3">
              The full detail is in the{" "}
              <Link
                to="/privacy"
                className="-my-2 inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
              >
                privacy policy
              </Link>
              .
            </p>
          </section>
        </div>

        <Link
          to="/"
          className="mt-8 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-6 text-base font-bold text-primary-foreground transition active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 sm:w-auto"
        >
          Plan my trip
        </Link>

        <LegalFooter more />
      </div>
    </main>
  );
}
