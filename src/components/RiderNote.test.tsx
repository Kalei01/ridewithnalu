import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RiderNote } from "./RiderNote";
import type { RiderQuote } from "@/content/rider-quotes";

const q = (n: number): RiderQuote => ({
  text: `words ${n}`,
  attribution: "A Nalu rider",
  received: "2026-01-01",
  consent: "test",
});

describe("RiderNote", () => {
  it("shows only the first quote, with no carousel, under three entries", () => {
    const html = renderToStaticMarkup(<RiderNote quotes={[q(1), q(2)]} />);
    expect(html).toContain("words 1");
    expect(html).not.toContain("words 2");
    expect(html).not.toContain("What riders say");
  });
  it("becomes a swipeable row at three entries", () => {
    const html = renderToStaticMarkup(<RiderNote quotes={[q(1), q(2), q(3)]} />);
    expect(html).toContain("What riders say");
    for (const n of [1, 2, 3]) expect(html).toContain(`words ${n}`);
  });
  it("renders nothing without quotes", () => {
    expect(renderToStaticMarkup(<RiderNote quotes={[]} />)).toBe("");
  });
});
