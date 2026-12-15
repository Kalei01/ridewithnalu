/**
 * Real rider quotes, and nothing else. Every entry is a rider's own words, used with their OK,
 * copied exactly. Never add sample, placeholder or invented text (not even commented out):
 * fake reviews are illegal (FTC rule, 2024) and would cost Nalu the trust this exists to earn.
 *
 * How a note becomes a quote: docs/passdown/premium.md ("Rider quotes").
 */
export type RiderQuote = {
  /** The rider's words, exactly as sent. */
  text: string;
  /** How the rider chose to be named: a first name, initials or "A Nalu rider". */
  attribution: string;
  /** Where they ride, when they said (optional). */
  area?: string;
  /** Date Nalu received the words (YYYY-MM-DD). */
  received: string;
  /** Why we may use it. */
  consent: string;
};

export const RIDER_QUOTES: readonly RiderQuote[] = [
  {
    text: "Nalu has always been spot on with my commute times.",
    attribution: "A regular Nalu rider",
    received: "2026-12-12",
    consent:
      "Said to Nalu's owner and used with the rider's OK, anonymous at their wish. Date is when it was added to the site.",
  },
];

/** The carousel appears only with at least this many real quotes; fewer show the first one alone. */
export const CAROUSEL_MIN_QUOTES = 3;

export function showQuoteCarousel(quotes: readonly RiderQuote[]): boolean {
  return quotes.length >= CAROUSEL_MIN_QUOTES;
}
