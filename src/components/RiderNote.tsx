import { Quote } from "lucide-react";
import { RIDER_QUOTES, showQuoteCarousel, type RiderQuote } from "@/content/rider-quotes";

/**
 * Real riders' words, from the curated file src/content/rider-quotes.ts (never written here).
 * One quote shows alone; at three or more it becomes a swipeable row. "One rider's words" is the
 * only label: the quote is shown as what it is, with no defensive caveat.
 */
function QuoteCard({ item, label }: { item: RiderQuote; label: string }) {
  return (
    <figure className="min-w-0 rounded-xl border border-border bg-background/50 px-4 py-3">
      <blockquote className="flex items-start gap-2 text-base font-semibold leading-6 text-foreground">
        <Quote className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p>&ldquo;{item.text}&rdquo;</p>
      </blockquote>
      <figcaption className="mt-1 pl-6 text-sm leading-6 text-muted-foreground">
        {item.attribution}
        {item.area ? `, ${item.area}` : ""} · {label}
      </figcaption>
    </figure>
  );
}

export function RiderNote({
  className = "",
  quotes = RIDER_QUOTES,
}: {
  className?: string;
  quotes?: readonly RiderQuote[];
}) {
  if (quotes.length === 0) return null;
  if (!showQuoteCarousel(quotes)) {
    const first = quotes[0] as RiderQuote;
    return (
      <div className={className}>
        <QuoteCard item={first} label="One rider’s words" />
      </div>
    );
  }
  return (
    <section aria-label="What riders say" className={className}>
      <ul className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {quotes.map((item) => (
          <li key={item.text} className="w-[85%] shrink-0 snap-start sm:w-[22rem]">
            <QuoteCard item={item} label="A rider’s words" />
          </li>
        ))}
      </ul>
    </section>
  );
}
