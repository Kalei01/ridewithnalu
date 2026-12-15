import { describe, expect, it } from "vitest";
import { shouldShowAccountSection } from "./answer-seen";

describe("shouldShowAccountSection", () => {
  it("hides the account section from a first-time visitor with no answer yet", () => {
    expect(shouldShowAccountSection({ answered: false, visits: 0 })).toBe(false);
    expect(shouldShowAccountSection({ answered: false, visits: 1 })).toBe(false);
  });
  it("shows it once an answer has appeared", () => {
    expect(shouldShowAccountSection({ answered: true, visits: 1 })).toBe(true);
  });
  it("shows it to returning visitors", () => {
    expect(shouldShowAccountSection({ answered: false, visits: 2 })).toBe(true);
  });
});
