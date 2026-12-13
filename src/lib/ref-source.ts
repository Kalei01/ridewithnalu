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

export function refFromUrl(search: string): string | null {
  const params = new URLSearchParams(search);
  return normalizeRef(params.get("ref")) ?? normalizeRef(params.get("utm_source"));
}

const VISIT_KEY = "nalu-visit-ref-v1";

/**
 * The link tag that brought this visit (e.g. guide-hours-live), kept for the browser tab's
 * session so the app's trip and answer counts carry the same tag as the landing, even after
 * the URL is tidied or the phone already holds an older first tag. The newest tag in a URL wins.
 */
export function visitRef(): string | null {
  try {
    const fresh = refFromUrl(window.location.search);
    if (fresh) {
      window.sessionStorage.setItem(VISIT_KEY, fresh);
      return fresh;
    }
    return normalizeRef(window.sessionStorage.getItem(VISIT_KEY));
  } catch {
    return refFromUrl(window.location.search);
  }
}

/** Remember this phone's first channel. Returns the stored channel, if any. */
export function captureRef(): string | null {
  visitRef(); // note this visit's tag before the URL can change
  try {
    const stored = normalizeRef(window.localStorage.getItem(KEY));
    if (stored) return stored;
    const fresh = refFromUrl(window.location.search);
    if (fresh) window.localStorage.setItem(KEY, fresh);
    return fresh;
  } catch {
    return refFromUrl(window.location.search);
  }
}
