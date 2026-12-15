import { ShareNalu } from "@/components/ShareNalu";
import { ShareExperienceLink } from "@/components/TellNalu";
import { WhyNaluLine } from "@/components/WhyNalu";
import type { ReactNode } from "react";
import { markWelcomeSeen } from "@/lib/welcome-seen";
import { tripHref, type GuideDestination } from "./destinations";
import { Link } from "@tanstack/react-router";
import {
  Bus,
  CarFront,
  ChevronDown,
  ChevronRight,
  MapPin,
  Scale,
  TrainFront,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { GUIDES, LAST_UPDATED, type GuideSlug } from "./guides";
import type { GuideFaq } from "./guide-head";
import { TryTripPanel } from "./TryTripPanel";
import { DriveVsRailDiagram } from "./DriveVsRailDiagram";
import "@/components/home/home.css";
import "./skyline-parking.css";

/**
 * Shared shell for the /guides pages: breadcrumbs, heading, a visible
 * "Last updated" line, the page body, visible FAQs (matching the FAQPage
 * JSON-LD), a clear link into the app, and related guides. Everything here
 * renders on the server; nothing is hidden behind client-only code.
 * Text stays at 16px or larger.
 */
export function GuideLayout({
  breadcrumb,
  eyebrow,
  title,
  intro,
  faqs,
  related,
  children,
  showHubCrumb = true,
  destination,
  take,
  lastUpdated,
  strip,
  showDiagram = true,
  whyNalu = false,
}: {
  breadcrumb: string;
  eyebrow?: string;
  title: string;
  /** The answer to the page's main question, in the first two sentences. */
  intro: ReactNode;
  faqs: GuideFaq[];
  related: GuideSlug[];
  children: ReactNode;
  showHubCrumb?: boolean;
  /** Where the "live answer" button starts a trip to, when the guide has one. */
  destination?: GuideDestination;
  /** "Nalu's take": a few plain sentences in Nalu's voice, built only from facts already on the page. */
  take?: string;
  /** One line on why Nalu rather than a map app, with a link to the comparison (the two Skyline guides). */
  whyNalu?: boolean;
  /** Overrides the shared "Last updated" label for a page that changed after the other guides. */
  lastUpdated?: string;
  /** "What to know": a few big figures from facts already on the page (StatTiles). */
  strip?: ReactNode;
  /** The drive-vs-rail picture under the trip panel; turn off on pages that never discuss driving. */
  showDiagram?: boolean;
}) {
  return (
    <main className="nh sg min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-14">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-2 text-base text-muted-foreground">
            <li>
              <Link
                to="/"
                className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline"
              >
                Nalu
              </Link>
            </li>
            {showHubCrumb && (
              <>
                <li aria-hidden="true">/</li>
                <li>
                  <Link
                    to="/guides"
                    className="inline-flex min-h-11 items-center underline-offset-4 hover:text-foreground hover:underline"
                  >
                    Guides
                  </Link>
                </li>
              </>
            )}
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-foreground">
              {breadcrumb}
            </li>
          </ol>
        </nav>

        <header className="mt-8 rounded-2xl px-4 py-5 sm:px-6">
          <p className="text-base font-bold uppercase tracking-[0.14em] text-primary">
            {eyebrow ?? "Nalu guide · Oʻahu"}
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">{title}</h1>
          <div className="mt-5 text-lg leading-8 text-foreground/90">{intro}</div>
          <p className="mt-4 text-base text-muted-foreground">
            Facts checked: {lastUpdated ?? LAST_UPDATED}
          </p>
          {whyNalu && <WhyNaluLine className="mt-3" />}
        </header>

        {strip && <div className="mt-8">{strip}</div>}

        {take && (
          <aside aria-labelledby="nalu-take" className="sg-card mt-6 p-5">
            <h2
              id="nalu-take"
              className="flex items-center gap-2 text-lg font-bold text-foreground"
            >
              <Waves className="size-5 text-primary" aria-hidden="true" />
              Nalu&apos;s take
            </h2>
            <p className="mt-2 text-base leading-7 text-foreground/90">{take}</p>
          </aside>
        )}

        {destination && (
          <div className="mt-6 grid gap-6">
            <TryTripPanel destination={destination} />
            {showDiagram && <DriveVsRailDiagram />}
          </div>
        )}

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10">{children}</div>

        <OpenNaluCta destination={destination} />

        {faqs.length > 0 && (
          <section className="mt-12" aria-labelledby="faq">
            <h2 id="faq" className="text-2xl font-bold">
              Common questions
            </h2>
            <div className="mt-4 grid gap-3">
              {faqs.map((item) => (
                <details key={item.q} className="sg-card group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    <h3 className="text-lg font-semibold">{item.q}</h3>
                    <ChevronDown
                      className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="px-4 pb-4 text-base leading-7 text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section className="mt-12" aria-labelledby="related">
            <h2 id="related" className="text-2xl font-bold">
              Related guides
            </h2>
            <ul className="mt-4 grid gap-3">
              {related.map((slug) => {
                const guide = GUIDES[slug];
                return (
                  <li key={slug}>
                    <Link
                      to={guide.path}
                      className="sg-card flex items-center gap-3 p-4 transition-colors hover:bg-accent"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-lg font-semibold text-foreground">
                          {guide.name}
                        </span>
                        <span className="mt-1 block text-base leading-7 text-muted-foreground">
                          {guide.summary}
                        </span>
                      </span>
                      <ChevronRight className="size-5 shrink-0 text-primary" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link
                  to="/guides"
                  className="inline-flex min-h-11 items-center text-base font-semibold text-primary underline-offset-4 hover:underline"
                >
                  All Oʻahu commute guides
                </Link>
              </li>
            </ul>
          </section>
        )}

        <GuideFooter />
      </div>
    </main>
  );
}

/**
 * The one call to action every guide carries. It goes straight to the planner
 * (never the introduction), with the guide's trip already started when the
 * guide has a clear destination.
 */
export function OpenNaluCta({ destination }: { destination?: GuideDestination | undefined }) {
  const className =
    "liquid-primary-action mt-5 inline-flex min-h-14 items-center justify-center rounded-2xl px-6 text-center text-base font-bold";
  return (
    <section className="sg-card mt-12 p-5 sm:p-6" aria-labelledby="open-nalu">
      <h2 id="open-nalu" className="text-xl font-bold">
        Get the live answer for your trip
      </h2>
      <p className="mt-2 text-base leading-7 text-muted-foreground">
        Nalu checks live traffic and TheBus and Skyline timetables for your exact trip, then tells
        you whether to drive or ride and when to leave. Free, no account needed.
      </p>
      {destination ? (
        <a href={tripHref(destination)} onClick={markWelcomeSeen} className={className}>
          Check your trip to {destination.name}
        </a>
      ) : (
        <Link to="/" onClick={markWelcomeSeen} className={className}>
          Plan my trip
        </Link>
      )}
      <div className="mt-3">
        <ShareNalu className="w-full sm:w-auto" />
      </div>
    </section>
  );
}

function GuideFooter() {
  const linkClass = "inline-flex min-h-11 items-center hover:text-foreground";
  return (
    <footer className="mt-12 border-t border-border pt-6 text-base text-muted-foreground">
      <nav aria-label="Site" className="flex flex-wrap gap-x-5 gap-y-1">
        <Link to="/" className={linkClass}>
          Plan my trip
        </Link>
        <Link to="/how-nalu-works" className={linkClass}>
          How Nalu works
        </Link>
        <Link to="/guides" className={linkClass}>
          Guides
        </Link>
        <Link to="/oahu-commute" className={linkClass}>
          Oʻahu commute guide
        </Link>
        <Link to="/install" className={linkClass}>
          Install
        </Link>
        <Link to="/privacy" className={linkClass}>
          Privacy
        </Link>
        <Link to="/terms" className={linkClass}>
          Terms
        </Link>
        <Link to="/disclaimer" className={linkClass}>
          Disclaimer
        </Link>
        <ShareExperienceLink className="text-base" />
      </nav>
      <p className="mt-4">
        Times and fares are for general planning. Service can change; check thebus.org for current
        timetables and fares.
      </p>
    </footer>
  );
}

/** Small icons for the sections most guides share, picked by section id. */
const SECTION_ICONS: Record<string, LucideIcon> = {
  drive: CarFront,
  rail: TrainFront,
  station: MapPin,
  bus: Bus,
  choose: Scale,
};

/** A guide section with a real h2, set in a card with an icon where one fits. */
export function GuideSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  const Icon = SECTION_ICONS[id];
  return (
    <section aria-labelledby={id} className="ease-in-view sg-card p-5 sm:p-6">
      <h2 id={id} className="flex items-start gap-3 text-2xl font-bold">
        {Icon && (
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary">
            <Icon className="size-5" aria-hidden="true" />
          </span>
        )}
        <span>{title}</span>
      </h2>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-4 text-base leading-7 text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

/** Bulleted list in guide body style. */
export function GuideList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="grid list-disc gap-2 pl-6">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

/** Simple responsive table; scrolls inside its own box on narrow phones. */
export function GuideTable({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: string[];
  rows: ReactNode[][];
}) {
  // The caption sits outside the scrolling box so it never gets clipped when a
  // wide table scrolls sideways on a phone.
  return (
    <figure className="sg-card">
      <figcaption className="px-4 pt-3 text-base font-semibold text-foreground">
        {caption}
      </figcaption>
      <div className="overflow-x-auto">
        <table
          aria-label={caption}
          className="w-full min-w-[20rem] border-collapse text-left text-base"
        >
          <thead>
            <tr className="border-b border-border">
              {head.map((cell) => (
                <th key={cell} scope="col" className="px-4 py-3 font-semibold text-foreground">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b border-border/60 last:border-0">
                {row.map((cell, cellIndex) =>
                  cellIndex === 0 ? (
                    <th
                      key={cellIndex}
                      scope="row"
                      className="px-4 py-3 align-top font-medium text-foreground"
                    >
                      {cell}
                    </th>
                  ) : (
                    <td key={cellIndex} className="px-4 py-3 align-top">
                      {cell}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/** Strong label inside body text. */
export function B({ children }: { children: ReactNode }) {
  return <span className="font-semibold text-foreground">{children}</span>;
}

/** External link to an official source. */
export function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="font-medium text-primary underline underline-offset-4" rel="noopener">
      {children}
    </a>
  );
}
