/**
 * Where a phone first came from: the ?ref= tag on links Nalu shares
 * (ridenalu.com/?ref=west), or utm_source as a fallback. First tag wins.
 */
const KEY = "nalu-ref-v1";

/** Lowercase letters, digits, - and _ only, up to 32 characters; anything else is ignored. */
export function normalizeRef(value: string | null | undefined): string | null {
  if (!value) return null;
  const ref = value.trim().toLowerCase();
  return /^[a-z0-9_-]{1,32}$/.test(ref) ? ref : null;
}

/**
 * A coarse channel name for a website host: AI assistants, search engines and big social
 * apps get their own name; any other website is just "site", so no site address is ever
 * stored. Returns null for an empty or unusable host.
 */
export function channelForHost(host: string | null | undefined): string | null {
  const h = (host ?? "")
    .trim()
    .toLowerCase()
    .replace(/^www\./, "");
  if (!/^[a-z0-9.-]{3,253}$/.test(h) || !h.includes(".")) return null;
  const is = (d: string) => h === d || h.endsWith("." + d);
  if (is("chatgpt.com") || is("openai.com")) return "chatgpt";
  if (is("claude.ai") || is("anthropic.com")) return "claude";
  if (is("perplexity.ai")) return "perplexity";
  if (is("gemini.google.com") || is("bard.google.com")) return "gemini";
  if (is("copilot.microsoft.com")) return "copilot";
  if (is("bing.com")) return "bing";
  if (is("duckduckgo.com")) return "duckduckgo";
  if (/^google\.[a-z.]{2,6}$/.test(h) || /\.google\.[a-z.]{2,6}$/.test(h)) return "google";
  if (is("facebook.com") || is("fb.com") || is("fb.me")) return "facebook";
  if (is("instagram.com")) return "instagram";
  if (is("t.co") || is("twitter.com") || is("x.com")) return "x";
  if (is("reddit.com")) return "reddit";
  if (is("youtube.com") || is("youtu.be")) return "youtube";
  return "site";
}

/** A utm_source that is a website name (ChatGPT sends utm_source=chatgpt.com) becomes its channel. */
function utmChannel(value: string | null): string | null {
  return normalizeRef(value) ?? channelForHost(value);
}

export function refFromUrl(search: string): string | null {
  const params = new URLSearchParams(search);
  return (
    normalizeRef(params.get("ref")) ??
    utmChannel(params.get("utm_source")) ??
    // Facebook adds this to links it sends people to, even when it sends no referrer.
    (params.has("fbclid") ? "facebook" : null)
  );
}

/**
 * The link tag if there is one, otherwise the channel of the website the visitor came
 * from (browser referrer, host only). A visit from Nalu's own site, or with no referrer,
 * has none. Many apps (messages, some AI apps) send no referrer, so those stay untagged.
 */
export function landingRef(
  search: string,
  referrer: string | null | undefined,
  ownHost?: string,
): string | null {
  const tagged = refFromUrl(search);
  if (tagged) return tagged;
  if (!referrer) return null;
  try {
    const host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, "");
    const own = (ownHost ?? "").toLowerCase().replace(/^www\./, "");
    if (own && host === own) return null;
    if (host === "ridenalu.com" || host.endsWith(".ridenalu.com")) return null;
    return channelForHost(host);
  } catch {
    return null;
  }
}

function browserLanding(): string | null {
  try {
    return landingRef(window.location.search, window.document?.referrer, window.location.hostname);
  } catch {
    return null;
  }
}

const VISIT_KEY = "nalu-visit-ref-v1";

/**
 * The link tag that brought this visit (e.g. guide-hours-live), kept for the browser tab's
 * session so the app's trip and answer counts carry the same tag as the landing, even after
 * the URL is tidied or the phone already holds an older first tag. The newest tag in a URL wins.
 */
export function visitRef(): string | null {
  try {
    const fresh = browserLanding();
    if (fresh) {
      window.sessionStorage.setItem(VISIT_KEY, fresh);
      return fresh;
    }
    return normalizeRef(window.sessionStorage.getItem(VISIT_KEY));
  } catch {
    return browserLanding();
  }
}

/** Remember this phone's first channel. Returns the stored channel, if any. */
export function captureRef(): string | null {
  visitRef(); // note this visit's tag before the URL can change
  try {
    const stored = normalizeRef(window.localStorage.getItem(KEY));
    if (stored) return stored;
    const fresh = browserLanding();
    if (fresh) window.localStorage.setItem(KEY, fresh);
    return fresh;
  } catch {
    return browserLanding();
  }
}
