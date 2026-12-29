import { afterEach, describe, expect, it, vi } from "vitest";
import { FOCUS_EVENT, focusTrafficReport } from "./map-focus";

afterEach(() => vi.unstubAllGlobals());

describe("traffic map focus", () => {
  it("falls back to the traffic page when the map is not mounted or does not contain the report", () => {
    const target = new EventTarget();
    vi.stubGlobal("window", target);
    expect(focusTrafficReport("remote")).toBe(false);
    target.addEventListener(FOCUS_EVENT, (event) => {
      if ((event as CustomEvent<{ id: string }>).detail.id === "nearby") event.preventDefault();
    });
    expect(focusTrafficReport("remote")).toBe(false);
    expect(focusTrafficReport("nearby")).toBe(true);
  });
});
