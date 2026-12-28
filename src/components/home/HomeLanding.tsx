import { Link } from "@tanstack/react-router";
import { PICKER_REF_PREFIX } from "@/lib/home/picker-handoff";
import { CommutePicker } from "@/components/CommutePicker";
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import {
  BellRing,
  Bus,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  Construction,
  TrafficCone,
} from "lucide-react";
import { LegalFooter } from "@/components/LegalFooter";
import { MoreBlock } from "@/components/MoreBlock";
import { GUIDES, TRIP_GUIDES } from "@/components/guides/guides";
import { introductionHidden, markWelcomeSeen } from "@/lib/welcome-seen";
import { WhyNalu } from "@/components/WhyNalu";
import { Waves } from "./Waves";
import { SeasonGreeting } from "@/components/seasonal/SeasonGreeting";
// Inlined in the page: the same icon is the tab icon (a separate fetch), so the logo must not be a second request.
import naluIcon from "../../../public/icons/nalu-icon.svg?inline";
import "./home.css";

const LiveIsland = lazy(() => import("./LiveIsland"));

const FEATURES = [
  { icon: BellRing, title: "Time-to-leave alerts", body: "One nudge when it’s time to go." },
  { icon: Bus, title: "Your bus, live", body: "Where it is and how far from your stop." },
  { icon: CalendarClock, title: "Arrive by", body: "Say when; Nalu says when to leave." },
  { icon: Construction, title: "Roadwork", body: "HDOT lane closures on your route." },
] as const;

export const FAQ = [
  [
    "Is Nalu free?",
    "Yes. No account is needed to check a trip. A free account saves your places and turns on alerts. Getting home safe will always be free.",
  ],
  [
    "How accurate is it?",
    "Nalu uses the latest information it can get, but traffic and buses can change after you leave. Treat the times as a strong guide, not a guarantee.",
  ],
] as const;

export const PLAN_AHEAD_LINKS = [
  [
    "/guides",
    "All commute guides",
    "Kapolei, ʻEwa Beach and Mililani to town, the airport, UH Mānoa and late nights.",
  ],
  [
    "/guides/skyline-rail-guide",
    "Skyline rail guide",
    "Hours, stations, fares and the bus connections at each station.",
  ],
  [
    "/roadwork",
    "Roadwork this week",
    "Planned freeway and highway lane closures from HDOT, checked through the day.",
  ],
  ["/install", "Put Nalu on your phone", "Add it to your Home Screen so it opens like an app."],
] as const;

/** The live island loads only as it scrolls near, keeping the first screen light. */
function IslandSection() {
  const holder = useRef<HTMLDivElement | null>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setShow(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShow(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const placeholder = (
    <div>
      <div className="nh-island-card nh-island-placeholder" />
      <div className="mt-3 h-5" />
    </div>
  );
  return (
    <section aria-labelledby="live-island" className="pb-8 pt-4">
      <h2 id="live-island" className="text-2xl font-black tracking-tight">
        Oʻahu right now
      </h2>
      <p className="mt-1 text-base leading-6 text-muted-foreground">
        Skyline trains where the timetable puts them, and what is live right now.
      </p>
      <div ref={holder} className="mt-4">
        {show ? (
          <Suspense fallback={placeholder}>
            <LiveIsland />
          </Suspense>
        ) : (
          placeholder
        )}
      </div>
      <Link
        to="/traffic"
        className="nh-card mt-3 flex min-h-14 items-center justify-between gap-3 px-4 text-base font-bold"
      >
        Accidents on Oʻahu right now
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      </Link>
    </section>
  );
}

/**
 * Nalu's new public home page (now live at "/"
 * it for "/"). The app first: a big "Where to?" box and one-tap places, then
 * what's happening on Oʻahu right now, the live island and the race demo.
 * Everything a search engine needs (the h1, FAQ text, guide links) is
 * server-rendered; the live parts load after.
 */
export function HomeLanding({
  onStart,
  markSeenOnMount = true,
}: {
  onStart?: () => void;
  /** "/" passes false: its gate decides first, then marks it seen. */
  markSeenOnMount?: boolean;
}) {
  const start = () => {
    markWelcomeSeen();
    onStart?.();
  };
  useEffect(() => {
    if (markSeenOnMount && !introductionHidden()) markWelcomeSeen();
  }, [markSeenOnMount]);
  return (
    <main className="nh min-h-[100dvh] overflow-x-clip text-foreground">
      <div className="nh-hero">
        <Waves />
        <div className="nh-pad mx-auto w-full max-w-3xl pb-6">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              onClick={start}
              className="flex min-h-11 items-center gap-2.5"
              aria-label="Open Nalu"
            >
              <img
                src={naluIcon}
                alt=""
                aria-hidden="true"
                width={40}
                height={40}
                className="size-10 rounded-[22%] shadow-[0_8px_24px_rgba(0,0,0,.35)]"
              />
              <span className="text-lg font-black tracking-tight">Nalu</span>
            </Link>
            <Link
              to="/traffic"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 px-4 text-sm font-bold"
            >
              <TrafficCone aria-hidden="true" className="size-4" /> Traffic now
            </Link>
          </div>

          <SeasonGreeting className="mt-4" />

          <h1 className="mt-5 text-[2.6rem] font-black leading-[1.02] tracking-[-0.04em] sm:text-6xl">
            Your Oʻahu commute, <span className="text-[var(--nalu-platinum-2)]">figured out.</span>
          </h1>
          <WhyNalu className="mt-3" />

          <CommutePicker refTag={`${PICKER_REF_PREFIX}home`} onOpen={markWelcomeSeen} className="mt-4" />
        </div>
      </div>

      <div className="nh-pad-x mx-auto w-full max-w-3xl">
        <IslandSection />

        <section aria-labelledby="features" className="border-t border-white/10 py-6">
          <h2 id="features" className="text-2xl font-black tracking-tight">
            Also in Nalu
          </h2>
          <ul className="nh-rail-scroll mt-3 pb-1">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <li key={title} className="nh-card w-[11.5rem] shrink-0 p-3">
                <Icon aria-hidden="true" className="size-5 text-[var(--nh-car)]" />
                <p className="mt-2 text-base font-bold leading-5">{title}</p>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="faq" className="border-t border-white/10 py-6">
          <h2 id="faq" className="text-2xl font-black tracking-tight">
            Questions
          </h2>
          <div className="mt-3 grid gap-2">
            {FAQ.map(([question, answer]) => (
              <details key={question} className="nh-details nh-card px-4">
                <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-2 text-base font-semibold">
                  {question}
                  <ChevronDown
                    aria-hidden="true"
                    className="nh-chevron size-5 shrink-0 text-muted-foreground"
                  />
                </summary>
                <p className="pb-4 text-base leading-7 text-muted-foreground">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <nav aria-labelledby="popular-commutes" className="border-t border-white/10 py-6">
          <details className="nh-details nh-card px-4">
            <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 py-2">
              <h2 id="popular-commutes" className="text-lg font-bold">
                Popular commutes
              </h2>
              <ChevronDown
                aria-hidden="true"
                className="nh-chevron size-5 shrink-0 text-muted-foreground"
              />
            </summary>
            <ul className="grid gap-1 pb-3">
              {TRIP_GUIDES.map((slug) => (
                <li key={slug}>
                  <Link
                    to={GUIDES[slug].path}
                    className="flex min-h-12 items-start gap-3 rounded-xl py-2"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-bold text-primary">
                        {GUIDES[slug].name}
                      </span>
                      <span className="block text-sm leading-6 text-muted-foreground">
                        {GUIDES[slug].summary}
                      </span>
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="mt-1 size-5 shrink-0 text-muted-foreground"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </details>
          <details className="nh-details nh-card mt-2 px-4">
            <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 py-2">
              <h2 id="plan-ahead" className="text-lg font-bold">
                Plan ahead
              </h2>
              <ChevronDown
                aria-hidden="true"
                className="nh-chevron size-5 shrink-0 text-muted-foreground"
              />
            </summary>
            <ul className="grid gap-1 pb-3">
              {PLAN_AHEAD_LINKS.map(([to, title, body]) => (
                <li key={to}>
                  <Link to={to} className="flex min-h-12 items-start gap-3 rounded-xl py-2">
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-bold text-primary">{title}</span>
                      <span className="block text-sm leading-6 text-muted-foreground">{body}</span>
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="mt-1 size-5 shrink-0 text-muted-foreground"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </nav>

        <MoreBlock className="border-t border-white/10 py-6" />

        <div className="pb-8">
          <LegalFooter onOpen={onStart} more />
        </div>
      </div>
    </main>
  );
}
