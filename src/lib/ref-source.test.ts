import { afterEach, describe, expect, it, vi } from "vitest";
import {
  captureRef,
  channelForHost,
  landingRef,
  normalizeRef,
  refFromUrl,
  visitRef,
} from "./ref-source";

describe("link tags", () => {
  it("reads ?ref= first, then utm_source", () => {
    expect(refFromUrl("?ref=West")).toBe("west");
    expect(refFromUrl("?utm_source=instagram")).toBe("instagram");
    expect(refFromUrl("?ref=uh&utm_source=instagram")).toBe("uh");
    expect(refFromUrl("")).toBeNull();
  });

  it("ignores anything that isn't a short, plain tag", () => {
    expect(normalizeRef("<script>")).toBeNull();
    expect(normalizeRef("a".repeat(33))).toBeNull();
    expect(normalizeRef("email_welcome")).toBe("email_welcome");
  });
});

function browser(search: string, local: Record<string, string> = {}) {
  const session: Record<string, string> = {};
  const mk = (store: Record<string, string>) => ({
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => void (store[k] = v),
  });
  const win = { location: { search }, localStorage: mk(local), sessionStorage: mk(session) };
  vi.stubGlobal("window", win);
  return win;
}

describe("guide to app link tag carry-through", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the tapped guide tag for the visit after the URL loses it", () => {
    const win = browser("?to=21.3,-157.8&ref=guide-hours-live");
    expect(visitRef()).toBe("guide-hours-live");
    win.location.search = "?to=21.3,-157.8"; // the app tidies the address
    expect(visitRef()).toBe("guide-hours-live");
  });

  it("prefers the visit's tag over an older first tag on the phone", () => {
    browser("?ref=guide-parking-live", { "nalu-ref-v1": "west" });
    expect(captureRef()).toBe("west"); // first-tag-wins stays for app opens
    expect(visitRef()).toBe("guide-parking-live");
  });

  it("is empty for a visit with no tag", () => {
    browser("");
    expect(visitRef()).toBeNull();
  });
});

describe("where a visitor came from", () => {
  it('names AI assistants, search and social, and calls other sites just "site"', () => {
    expect(channelForHost("chatgpt.com")).toBe("chatgpt");
    expect(channelForHost("claude.ai")).toBe("claude");
    expect(channelForHost("www.google.com")).toBe("google");
    expect(channelForHost("gemini.google.com")).toBe("gemini");
    expect(channelForHost("l.facebook.com")).toBe("facebook");
    expect(channelForHost("some-blog.example.org")).toBe("site");
    expect(channelForHost("")).toBeNull();
  });

  it("reads utm_source=chatgpt.com as chatgpt", () => {
    expect(refFromUrl("?utm_source=chatgpt.com")).toBe("chatgpt");
    expect(refFromUrl("?ref=west&utm_source=chatgpt.com")).toBe("west");
  });

  it("uses the referrer only when there is no tag, and never for Nalu's own pages", () => {
    expect(landingRef("", "https://www.google.com/", "ridenalu.com")).toBe("google");
    expect(landingRef("?ref=guide-hours", "https://www.google.com/", "ridenalu.com")).toBe(
      "guide-hours",
    );
    expect(landingRef("", "https://ridenalu.com/guides", "ridenalu.com")).toBeNull();
    expect(landingRef("", "", "ridenalu.com")).toBeNull();
    expect(landingRef("", "not a url", "ridenalu.com")).toBeNull();
  });
});

describe("Facebook links", () => {
  it("counts a link Facebook sent as facebook, unless we tagged it", () => {
    expect(refFromUrl("?fbclid=abc")).toBe("facebook");
    expect(refFromUrl("?ref=fb-share&fbclid=abc")).toBe("fb-share");
  });
});
