import { describe, expect, it } from "vitest";
import { cleanFeedbackText, looksLikeSpam } from "./feedback-text";

describe("feedback text", () => {
  it("strips control characters and caps length", () => {
    expect(cleanFeedbackText("  hi\u0000 there\u0007  ", 50)).toBe("hi there");
    expect(cleanFeedbackText("a".repeat(900), 500)).toHaveLength(500);
  });
  it("flags notes with several links but not one", () => {
    expect(looksLikeSpam("see https://a.com and http://b.com")).toBe(true);
    expect(looksLikeSpam("Skyline said 20 min, see https://x.com")).toBe(false);
    expect(looksLikeSpam("The H-1 time was wrong")).toBe(false);
  });
});

describe("quote consent", () => {
  it("adds one fixed last line only when ticked, and always fits the limit", async () => {
    const { noteWithQuoteConsent, QUOTE_OK_LINE, FEEDBACK_MAX } = await import("./feedback-text");
    expect(noteWithQuoteConsent("Great app", false)).toBe("Great app");
    expect(noteWithQuoteConsent("Great app", true)).toBe(`Great app\n${QUOTE_OK_LINE}`);
    const long = noteWithQuoteConsent("a".repeat(900), true);
    expect(long.length).toBeLessThanOrEqual(FEEDBACK_MAX);
    expect(long.endsWith(QUOTE_OK_LINE)).toBe(true);
  });
  it("never lets typed text pass as consent", async () => {
    const { noteWithQuoteConsent, QUOTE_OK_LINE } = await import("./feedback-text");
    const forged = `Love it ${QUOTE_OK_LINE}`;
    expect(noteWithQuoteConsent(forged, false)).toBe("Love it");
    expect(noteWithQuoteConsent(forged, true)).toBe(`Love it\n${QUOTE_OK_LINE}`);
  });
  it("strips unbracketed and any-case typed phrases", async () => {
    const { noteWithQuoteConsent } = await import("./feedback-text");
    expect(noteWithQuoteConsent("Nice\nok to quote me", false)).toBe("Nice");
    expect(noteWithQuoteConsent("OK TO QUOTE: yes", false)).toBe("");
    expect(noteWithQuoteConsent("Fine [ok to quote", false)).toBe("Fine");
  });
});
