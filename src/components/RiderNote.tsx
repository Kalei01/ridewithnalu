import { Quote } from "lucide-react";

/**
 * One real rider's words, with the honest caveat attached, shown right next to the
 * "pick where you're headed" buttons so a visitor can test the claim on their own
 * trip. Copy lives here so it can change in one place. It is a single rider's
 * experience, not a statistic; keep it that way.
 */
export const RIDER_NOTE = {
  quote: "Nalu has always been spot on with my commute times.",
  who: "A regular Nalu rider",
  caveat: "One rider's experience; results vary with traffic, weather and schedules.",
  nudge: "Try it on your trip.",
};

export function RiderNote({ className = "" }: { className?: string }) {
  return (
    <figure
      className={`rounded-xl border border-border bg-background/50 px-4 py-3 ${className}`}
    >
      <blockquote className="flex items-start gap-2 text-base font-semibold leading-6 text-foreground">
        <Quote className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p>&ldquo;{RIDER_NOTE.quote}&rdquo;</p>
      </blockquote>
      <figcaption className="mt-1 pl-6 text-base leading-6 text-muted-foreground">
        {RIDER_NOTE.who}. {RIDER_NOTE.caveat} {RIDER_NOTE.nudge}
      </figcaption>
    </figure>
  );
}
