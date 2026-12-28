import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { LegalFooter } from "@/components/LegalFooter";
import { ShareButton } from "@/components/ShareButton";
import { funnelStep } from "@/lib/funnel";
import { SITE_URL } from "@/lib/site";
import { getTrafficNow } from "@/lib/traffic-now.functions";
import {
  RECENT_MS,
  ago,
  clock,
  isDriverReport,
  milesBetween,
  trafficHeadline,
  type TrafficNow,
  type TrafficReport,
} from "@/lib/traffic-view";

const TrafficSpotMap = lazy(() => import("@/components/TrafficSpotMap"));
const NEAR_MILES = 5;
type Me = { lat: number; lon: number };

const PAGE_URL = SITE_URL + "/traffic";
const TITLE = "Oʻahu Traffic Now: Accidents on H-1 and Island Roads | Nalu";
const DESCRIPTION =
  "Accidents, stalled cars and road problems on Oʻahu right now, from Honolulu Police reports: H-1, H-2, Moanalua Freeway and streets island-wide.";
const SHARE_TITLE = "Oʻahu traffic right now";
const SHARE_IMAGE = SITE_URL + "/social-traffic.png";

const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "Is there an accident on H-1 right now?",
    a: "This page lists the accidents Honolulu Police have reported in the last 90 minutes, with freeways first. If there's none on H-1 here, we don't have a report of one, which isn't a promise the road is clear.",
  },
  {
    q: "How fresh are these reports?",
    a: "The city updates its police traffic feed about every 5 minutes, and this page checks it every minute. A very new accident may not be posted yet.",
  },
  {
    q: "How bad is the accident and is it cleared?",
    a: "The police feed doesn't say, apart from noting when a vehicle was towed. It also doesn't show lanes blocked, delays or when a scene is cleared.",
  },
];

export const Route = createFileRoute("/traffic")({
  // A failed or rate-limited read shows "can't get reports", never an error page.
  loader: () =>
    getTrafficNow().catch((): TrafficNow => {
      const now = Date.now();
      return {
        checked: false,
        checkedAtMs: now,
        nowMs: now,
        newestMs: null,
        stale: false,
        reports: [],
      };
    }),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "robots", content: "index,follow" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: SHARE_TITLE },
      { property: "og:description", content: "Accidents and road problems from police reports." },
      { property: "og:url", content: PAGE_URL },
      { property: "og:image", content: SHARE_IMAGE },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: SHARE_TITLE },
      { name: "twitter:image", content: SHARE_IMAGE },
      { name: "twitter:description", content: "Accidents and road problems from police reports." },
      { property: "og:image:alt", content: "Oʻahu traffic right now, on Nalu" },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQS.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  }),
  component: TrafficPage,
});

const REFRESH_MS = 60_000;
/** How long a list already on screen is kept when a refresh fails. */
const KEEP_MS = 15 * 60_000;

function distance(miles: number, exact: boolean) {
  if (miles < 1) return exact ? "under 1 mi from you" : "close to you";
  return `${exact ? "" : "about "}${Math.round(miles)} mi from you`;
}

function ReportCard({ r, now, me }: { r: TrafficReport; now: number; me: Me | null }) {
  const [open, setOpen] = useState(false);
  const miles = me && r.spot ? milesBetween(me, r.spot) : null;
  const body = (
    <>
      <span
        className={`block text-sm font-bold ${r.kind === "collision" || r.kind === "closure" ? "text-destructive" : "text-muted-foreground"}`}
      >
        {r.label}
        {miles === null ? "" : ` · ${distance(miles, r.spot?.exact === true)}`}
      </span>
      <span className="mt-1 block text-xl font-bold leading-7">{r.place}</span>
      {r.near ? <span className="block text-base">Near {r.near}</span> : null}
      <span className="mt-1 block text-base text-muted-foreground">
        <span className="whitespace-nowrap font-semibold text-foreground">{ago(r.atMs, now)}</span>
        {r.area ? ` · ${r.area}` : ""}
        <span className="whitespace-nowrap"> · {clock(r.atMs)}</span>
      </span>
    </>
  );
  if (!r.spot)
    return (
      <li className="rounded-2xl border border-border p-4">
        {body}
        {isDriverReport(r) ? null : (
          // We don't know the exact spot, so Google looks up the same words.
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.place}, Oahu, HI`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-base font-semibold text-primary"
          >
            <MapPin className="size-4" aria-hidden="true" /> Look up on Google Maps
          </a>
        )}
      </li>
    );
  return (
    <li className="rounded-2xl border border-border">
      <button
        type="button"
        className="block w-full rounded-2xl p-4 text-left"
        aria-expanded={open}
        onClick={() => {
          if (!open) funnelStep("maps_opened", "traffic-map");
          setOpen(!open);
        }}
      >
        {body}
        <span className="mt-2 inline-flex items-center gap-1.5 text-base font-semibold text-primary">
          <MapPin className="size-4" aria-hidden="true" /> {open ? "Hide map" : "Show on map"}
        </span>
      </button>
      {open ? (
        <div className="px-3 pb-3">
          <Suspense fallback={<p className="p-3 text-base">Loading map…</p>}>
            <TrafficSpotMap {...r.spot} label={`${r.label}, ${r.place}`} />
          </Suspense>
          {r.spot.exact ? null : (
            <p className="mt-2 text-sm text-muted-foreground">
              The circle is a rough area, not the exact spot.
            </p>
          )}
        </div>
      ) : null}
    </li>
  );
}

function ReportList({
  reports,
  now,
  me,
}: {
  reports: TrafficReport[];
  now: number;
  me: Me | null;
}) {
  return (
    <ul className="mt-3 grid gap-3">
      {reports.map((r) => (
        <ReportCard key={r.id} r={r} now={now} me={me} />
      ))}
    </ul>
  );
}

/** The location stays on the phone: it only sorts the list already on screen. */
function useMyLocation() {
  const [me, setMe] = useState<Me | null>(null);
  const [state, setState] = useState<"idle" | "asking" | "failed">("idle");
  const ask = () => {
    if (!navigator.geolocation) return setState("failed");
    setState("asking");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setMe({ lat: p.coords.latitude, lon: p.coords.longitude });
        setState("idle");
      },
      () => setState("failed"),
      { timeout: 10_000, maximumAge: 60_000 },
    );
  };
  return { me, state, ask };
}

function TrafficPage() {
  const loaded = Route.useLoaderData();
  // A weak signal must not wipe the list a stuck driver is reading.
  const last = useRef<TrafficNow | null>(null);
  if (loaded.checked) last.current = loaded;
  const kept =
    !loaded.checked && last.current && loaded.nowMs - last.current.checkedAtMs <= KEEP_MS
      ? { ...last.current, nowMs: loaded.nowMs, stale: true }
      : null;
  const data = kept ?? loaded;
  const { me, state, ask } = useMyLocation();
  const router = useRouter();
  // Refresh while the page is on screen, and as soon as it comes back.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void router.invalidate();
    };
    const timer = window.setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  const now = data.nowMs;
  const road = data.reports.filter((r) => !isDriverReport(r));
  const recent = road.filter((r) => now - r.atMs <= RECENT_MS);
  const earlier = road.filter((r) => now - r.atMs > RECENT_MS);
  const drivers = data.reports.filter((r) => isDriverReport(r) && now - r.atMs <= RECENT_MS);
  const near = me
    ? recent
        .filter((r) => r.spot && milesBetween(me, r.spot) <= NEAR_MILES)
        .sort((a, b) => milesBetween(me, a.spot!) - milesBetween(me, b.spot!))
    : [];
  const rest = recent.filter((r) => !near.includes(r));
  const freeways = rest.filter((r) => r.freeway);
  const streets = rest.filter((r) => !r.freeway);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-5 py-8 sm:px-8 sm:py-14">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center text-sm font-semibold text-muted-foreground underline-offset-4 hover:underline"
        >
          ← Open Nalu
        </Link>
        <div className="mt-6">
          <h1 className="text-3xl font-black tracking-tight sm:text-5xl">
            Oʻahu traffic right now
          </h1>
          <p className="mt-4 text-xl font-semibold">{trafficHeadline(data)}</p>
          {data.checked ? (
            <p className="mt-2 text-base text-muted-foreground">
              Police reports.
              {data.newestMs ? ` Newest ${clock(data.newestMs)}.` : ""}{" "}
              {data.stale
                ? `We couldn’t update since ${clock(data.checkedAtMs)}.`
                : `Checked ${clock(data.checkedAtMs)}.`}
            </p>
          ) : null}
        </div>

        {data.checked && !me ? (
          <div className="mt-6">
            <button
              type="button"
              onClick={ask}
              disabled={state === "asking"}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-border px-5 text-base font-bold"
            >
              <LocateFixed className="size-4" aria-hidden="true" />
              {state === "asking" ? "Finding you…" : "Show what’s near me"}
            </button>
            <p className="mt-2 text-sm text-muted-foreground" role="status">
              {state === "failed"
                ? "We couldn’t get your location. Check that location is allowed for this site."
                : "Your location stays on your phone."}
            </p>
          </div>
        ) : null}
        {me && data.checked ? (
          <section className="mt-9" aria-labelledby="near">
            <h2 id="near" className="text-2xl font-bold">
              Near you (within {NEAR_MILES} miles)
            </h2>
            {near.length > 0 ? (
              <ReportList me={me} reports={near} now={now} />
            ) : (
              <p className="mt-2 text-base text-muted-foreground">
                Nothing we could place within {NEAR_MILES} miles. Check the full list below.
              </p>
            )}
          </section>
        ) : null}
        {freeways.length > 0 ? (
          <section className="mt-9" aria-labelledby="freeways">
            <h2 id="freeways" className="text-2xl font-bold">
              Freeways
            </h2>
            <ReportList me={me} reports={freeways} now={now} />
          </section>
        ) : null}
        {streets.length > 0 ? (
          <section className="mt-9" aria-labelledby="streets">
            <h2 id="streets" className="text-2xl font-bold">
              Other roads
            </h2>
            <ReportList me={me} reports={streets} now={now} />
          </section>
        ) : null}
        {drivers.length > 0 ? (
          <details className="mt-4">
            <summary className="min-h-11 cursor-pointer text-base font-semibold">
              Driver reports and complaints ({drivers.length})
            </summary>
            <ReportList me={me} reports={drivers} now={now} />
          </details>
        ) : null}
        {earlier.length > 0 ? (
          <details className="mt-4">
            <summary className="min-h-11 cursor-pointer text-base font-semibold">
              Earlier: 90 minutes to 3 hours ago ({earlier.length})
            </summary>
            <ReportList me={me} reports={earlier} now={now} />
          </details>
        ) : null}

        <div className="mt-9 grid gap-3 sm:grid-cols-2">
          <Link
            to="/"
            onClick={() => funnelStep("landed_app", "traffic-cta")}
            className="liquid-primary-action inline-flex min-h-14 items-center justify-center rounded-2xl px-6 text-base font-bold"
          >
            Should I drive or take the train?
          </Link>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`${PAGE_URL}?ref=fb-share`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-14 items-center justify-center rounded-2xl border border-border px-6 text-base font-bold"
          >
            Share on Facebook
          </a>
          <ShareButton
            label="Share this page"
            text="Oʻahu traffic right now, from police reports:"
            url={`${PAGE_URL}?ref=share-traffic`}
            className="min-h-14 rounded-2xl"
          />
        </div>

        <section className="mt-12" aria-labelledby="questions">
          <h2 id="questions" className="text-2xl font-bold">
            Questions
          </h2>
          <div className="mt-4 grid gap-5">
            {FAQS.map((f) => (
              <div key={f.q}>
                <h3 className="text-lg font-semibold">{f.q}</h3>
                <p className="mt-1 text-base leading-7 text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <p className="mt-10 text-base leading-7 text-muted-foreground">
          Source: Honolulu Police Department via Honolulu Open Data. Reports can be late, incomplete
          or wrong, and don’t show lanes or delays. In an emergency call 911. Planned lane closures
          are on the{" "}
          <Link to="/roadwork" className="font-semibold text-primary underline underline-offset-4">
            roadwork page
          </Link>
          . Don’t use your phone while driving.
        </p>
      </div>
      <LegalFooter />
    </main>
  );
}
