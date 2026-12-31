import { LegalFooter } from "@/components/LegalFooter";
import { Link, createFileRoute } from "@tanstack/react-router";
import { SITE_URL } from "@/lib/site";
import { HOLO_FARES } from "@/lib/fares";
import { GUIDES, TRIP_GUIDES } from "@/components/guides/guides";

// Facts below come from TheBus's GTFS timetable (checked October 2026) and the
// HOLO fare table in src/lib/fares.ts. Update them when the timetable changes.
// Sources (checked October 22, 2026): TomTom Traffic Index, Honolulu, HI, 2025
// (tomtom.com/traffic-index/city/honolulu-hi/, rush-hour view set to City: 10 km in
// 25 min 6 s morning at 79.1% congestion, 26 min 19 s evening at 81.3%, 88 hours lost in
// rush hour, 1 hr 16 min more than 2024; average 10 km trip 20 min 59 s; Metro view:
// 16 min 51 s morning, 18 min 38 s evening, 56 hours). TomTom gives no rush-hour clock
// times, so none are stated. Re-check each year when the new index is published.
const SKYLINE_STATIONS = [
  "East Kapolei (Kualakaʻi)",
  "UH West Oʻahu (Keoneʻae)",
  "Hoʻopili (Honouliuli)",
  "West Loch (Hōʻaeʻae)",
  "Waipahu Transit Center (Pouhala)",
  "Leeward Community College (Halaulani)",
  "Pearl Highlands (Waiawa)",
  "Pearlridge (Kalauao)",
  "Aloha Stadium (Hālawa)",
  "Joint Base Pearl Harbor–Hickam (Makalapa)",
  "Daniel K. Inouye International Airport (Lelepaua)",
  "Lagoon Drive (Ahua)",
  "Kalihi Transit Center (Kahauiki)",
];

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "What are Skyline's hours?",
    a: "Skyline normally runs daily, with the first trains around 4:00 AM and the last around 10:35 PM. Trains come about every 10 minutes for most of the day and less often late in the evening.",
  },
  {
    q: "Where does Skyline go?",
    a: `Skyline currently runs between East Kapolei (Kualakaʻi) and Kalihi Transit Center (Kahauiki), with ${SKYLINE_STATIONS.length} stations including Pearlridge, Aloha Stadium and the airport. To reach downtown Honolulu, riders transfer to TheBus.`,
  },
  {
    q: "How much does Skyline cost?",
    a: `A single ride is ${HOLO_FARES.singleRide} with a HOLO card, and it includes free transfers between TheBus and Skyline for ${HOLO_FARES.transferWindowHours} hours.`,
  },
  {
    q: "Is it faster to drive or take the bus or Skyline on Oʻahu?",
    a: "It depends on the trip and the time. Outside rush hour, driving is usually faster. In heavy H-1 traffic, Skyline or an express bus can win, especially along the Leeward side. Nalu checks live traffic and the current timetable for your exact trip and tells you which is faster right now.",
  },
  {
    q: "Is Nalu free?",
    a: "Yes. Nalu is free and works without an account. A free account only saves places like Home and Work.",
  },
];


// This page is about choosing between driving, TheBus and Skyline. Skyline's
// hours and fares have their own guide, so the title leaves them to it.
const TITLE = "Oʻahu Commute: When Driving, TheBus or Skyline Wins | Nalu";
const DESCRIPTION =
  "How to choose between driving H-1, TheBus and Skyline on Oʻahu: what changes the answer, when transit beats traffic, and guides for common commutes.";

export const Route = createFileRoute("/oahu-commute")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "robots", content: "index,follow,max-image-preview:large" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:image", content: SITE_URL + "/social-card.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: SITE_URL + "/social-card.png" },
      { property: "og:url", content: SITE_URL + "/oahu-commute" },
    ],
    links: [{ rel: "canonical", href: SITE_URL + "/oahu-commute" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebPage",
              name: "Oʻahu commute: when driving, TheBus or Skyline wins",
              url: SITE_URL + "/oahu-commute",
              description:
                "How to choose between driving, TheBus and Skyline for an Oʻahu commute, with a summary of Skyline and guides for common commutes.",
              isPartOf: { "@type": "WebSite", name: "Nalu", url: SITE_URL },
              about: { "@type": "Thing", name: "Oʻahu commuting" },
            },
            {
              "@type": "FAQPage",
              mainEntity: FAQS.map((item) => ({
                "@type": "Question",
                name: item.q,
                acceptedAnswer: { "@type": "Answer", text: item.a },
              })),
            },
          ],
        }),
      },
    ],
  }),
  component: OahuCommutePage,
});

function OahuCommutePage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-16">
        <Link
          to="/"
          className="text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          ← Open Nalu
        </Link>

        <header className="mt-10">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">
            Nalu · Oʻahu
          </p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
            Oʻahu commute planning without the guesswork
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground">
            Nalu helps Oʻahu commuters compare the trip that makes the most sense right now:
            driving, Skyline rail, and TheBus. Instead of making you interpret several apps,
            Nalu puts the commute decision in one place.
          </p>
        </header>

        <section className="mt-12 grid gap-8" aria-labelledby="how-it-works">
          <div>
            <h2 id="how-it-works" className="text-2xl font-bold">
              How Nalu compares an Oʻahu commute
            </h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              Nalu considers current drive conditions and available transit information,
              including Skyline and TheBus schedules, then compares the trip from your starting
              point to your destination. When information is unavailable or uncertain, Nalu
              identifies that instead of pretending the data is more precise than it is.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold">Skyline or driving?</h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              The fastest-looking option is not always the simplest trip. A transit trip can
              include getting to a station, waiting for a train, changing rides, and walking
              at the other end. A driving trip can change with traffic, crashes, roadwork,
              lane closures, and other incidents. Nalu is designed to put those pieces into
              one comparable trip view.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold">Built around real Oʻahu travel</h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              Nalu is focused on Oʻahu rather than trying to be a general-purpose map. It is
              designed around the practical question local commuters ask before leaving:
              should I drive or take rail and bus for this trip?
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold">Plan around when you need to arrive</h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              Nalu also supports Arrive By planning, so a commuter can work backward from a
              desired arrival time instead of simply asking what is fastest at this exact
              moment.
            </p>
          </div>
        </section>

        <section className="mt-12" aria-labelledby="rush-hour">
          <h2 id="rush-hour" className="text-2xl font-bold">How heavy is rush hour in Honolulu?</h2>
          <p className="mt-3 leading-7 text-muted-foreground">
            Compared with an average trip, rush hour adds about four to five minutes to a 10 km drive,
            and TomTom does not publish clock times for it. In its 2025 Traffic Index, a 10 km drive in central Honolulu took 25 minutes
            in the morning rush and 26 in the evening rush, against about 21 minutes on an average
            trip.
          </p>
          <ul className="mt-4 grid gap-2 leading-7 text-muted-foreground">
            <li><span className="font-semibold text-foreground">Morning rush:</span> 10 km in 25 min 6 s, with a congestion level of 79.1%.</li>
            <li><span className="font-semibold text-foreground">Evening rush:</span> 10 km in 26 min 19 s, with a congestion level of 81.3%.</li>
            <li><span className="font-semibold text-foreground">TomTom's figure for time lost to rush-hour traffic, 2025:</span> 88 hours, which is 1 hour 16 minutes more than in 2024.</li>
          </ul>
          <p className="mt-4 leading-7 text-muted-foreground">
            TomTom's congestion level is the extra travel time compared with free-flowing traffic, so
            79.1% means the drive took about 79% longer than it would with no traffic. These are yearly averages for central Honolulu.
            For the wider metro area TomTom reports lower rush-hour times, 16 min 51 s in the morning
            and 18 min 38 s in the evening. Your own route can be better or worse, which is why Nalu
            checks live traffic for your exact trip and compares it with the train and bus.
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Source: TomTom Traffic Index 2025, Honolulu, HI (checked October 2026).
          </p>
        </section>

        <section className="mt-12" aria-labelledby="skyline">
          <h2 id="skyline" className="text-2xl font-bold">Skyline at a glance</h2>
          <ul className="mt-4 grid gap-2 leading-7 text-muted-foreground">
            <li>
              <span className="font-semibold text-foreground">Usual hours:</span> daily, about 4:00
              AM to 10:35 PM.
            </li>
            <li><span className="font-semibold text-foreground">How often:</span> about every 10 minutes most of the day; less often late evening.</li>
            <li><span className="font-semibold text-foreground">Fare:</span> {HOLO_FARES.singleRide} with a HOLO card, with free TheBus–Skyline transfers for {HOLO_FARES.transferWindowHours} hours.</li>
            <li><span className="font-semibold text-foreground">Route:</span> East Kapolei to Kalihi Transit Center. Downtown Honolulu is a TheBus connection from there.</li>
          </ul>
          <h3 className="mt-6 text-lg font-semibold">Stations, west to east</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-6 leading-7 text-muted-foreground">
            {SKYLINE_STATIONS.map((station) => (
              <li key={station}>{station}</li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-muted-foreground">Source: TheBus timetable, October 2026.</p>
        </section>

        <section className="mt-12" aria-labelledby="questions">
          <h2 id="questions" className="text-2xl font-bold">Common questions</h2>
          <div className="mt-4 grid gap-5">
            {FAQS.map((item) => (
              <div key={item.q}>
                <h3 className="text-lg font-semibold">{item.q}</h3>
                <p className="mt-1 leading-7 text-muted-foreground">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        <nav className="mt-12" aria-labelledby="commute-guides">
          <h2 id="commute-guides" className="text-2xl font-bold">
            Guides for common commutes
          </h2>
          <ul className="mt-4 grid gap-3">
            {TRIP_GUIDES.map((slug) => (
              <li key={slug}>
                <Link
                  to={GUIDES[slug].path}
                  className="font-semibold text-primary underline underline-offset-4"
                >
                  {GUIDES[slug].name}
                </Link>
                <p className="mt-1 leading-7 text-muted-foreground">{GUIDES[slug].summary}</p>
              </li>
            ))}
          </ul>
        </nav>

        <Link
          to="/"
          className="liquid-primary-action mt-10 inline-flex min-h-14 items-center justify-center rounded-2xl px-6 text-base font-bold"
        >
          Check your trip in Nalu
        </Link>

        <p className="mt-6 text-base leading-7 text-muted-foreground">
          Looking for more detail? See the{" "}
          <Link to="/guides/skyline-rail-guide" className="font-medium text-primary underline underline-offset-4">
            full Skyline rail guide
          </Link>{" "}
          or{" "}
          <Link to="/guides" className="font-medium text-primary underline underline-offset-4">
            all Oʻahu commute guides
          </Link>
          , including the airport, UH Mānoa, Kapolei and late-night trips.
        </p>

        <section className="mt-12 rounded-2xl border border-border bg-card/60 p-6" aria-labelledby="data">
          <h2 id="data" className="text-xl font-bold">Live information and sources</h2>
          <p className="mt-3 leading-7 text-muted-foreground">
            Driving times come from TomTom live traffic. Bus and Skyline times come from
            TheBus’s official timetable, with live TheBus arrival estimates where available.
            Weather comes from the National Weather Service. When information is missing or
            out of date, Nalu says so.
          </p>
        </section>

        <LegalFooter />
      </div>
    </main>
  );
}
