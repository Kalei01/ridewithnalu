import { Link } from "@tanstack/react-router";
import { MapPinned, Route, Timer } from "lucide-react";

/**
 * Why Nalu, answered where a visitor decides. Each line states what Nalu does (central verdict reason,
 * leave-time alerts and the "heavier than usual" note, drive + Skyline + bus rows). No claim about what other apps lack.
 */
const POINTS = [
  {
    icon: Route,
    lead: "One pick, with the reason.",
    body: "Drive, TheBus or Skyline, like “Drive gets you there about 36 min sooner.”",
  },
  {
    icon: Timer,
    lead: "Knows when to leave.",
    body: "Can nudge you when it’s time to go, and say when traffic is heavier than usual.",
  },
  {
    icon: MapPinned,
    lead: "Plans the mix in one trip.",
    body: "Drive to a Skyline station, ride, then a bus for the last stretch.",
  },
] as const;

export function WhyNalu({ className = "" }: { className?: string }) {
  return (
    <div className={className}>
      <ul className="grid gap-2">
        {POINTS.map(({ icon: Icon, lead, body }) => (
          <li key={lead} className="flex items-start gap-2.5 text-[0.9375rem] leading-[1.35]">
            <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--nh-car)]" />
            <span className="text-muted-foreground">
              <strong className="font-bold text-foreground">{lead}</strong> {body}
            </span>
          </li>
        ))}
      </ul>
      <Link
        to="/guides/nalu-vs-google-maps"
        className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
      >
        Compare with Google Maps →
      </Link>
    </div>
  );
}

/** The one-line version for the Skyline guides. */
export function WhyNaluLine({ className = "" }: { className?: string }) {
  return (
    <p className={`text-base leading-7 text-muted-foreground ${className}`}>
      Nalu compares driving, TheBus and Skyline live for your trip and picks one, with the reason.{" "}
      <Link
        to="/guides/nalu-vs-google-maps"
        className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
      >
        Compare with Google Maps →
      </Link>
    </p>
  );
}
