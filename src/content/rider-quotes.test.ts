import { describe, expect, it } from "vitest";
import { CAROUSEL_MIN_QUOTES, RIDER_QUOTES, showQuoteCarousel, type RiderQuote } from "./rider-quotes";

const quote = (n: number): RiderQuote => ({
  text: `q${n}`,
  attribution: "x",
  received: "2026-01-01",
  consent: "test",
});

describe("rider quote carousel threshold", () => {
  it("needs at least three real quotes", () => {
    expect(CAROUSEL_MIN_QUOTES).toBe(3);
    expect(showQuoteCarousel([])).toBe(false);
    expect(showQuoteCarousel([quote(1)])).toBe(false);
    expect(showQuoteCarousel([quote(1), quote(2)])).toBe(false);
    expect(showQuoteCarousel([quote(1), quote(2), quote(3)])).toBe(true);
    expect(showQuoteCarousel([quote(1), quote(2), quote(3), quote(4)])).toBe(true);
  });

  it("every curated quote carries its words, attribution, date and consent", () => {
    for (const item of RIDER_QUOTES) {
      expect(item.text.trim().length).toBeGreaterThan(0);
      expect(item.attribution.trim().length).toBeGreaterThan(0);
      expect(item.received).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(item.consent.trim().length).toBeGreaterThan(0);
    }
  });
});
