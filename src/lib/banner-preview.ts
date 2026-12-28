import { useEffect, useState } from "react";

/** Josh's preview of the refined traffic banner: "/?banner=1" (tab only; "?banner=0" ends it). */
const KEY = "nalu-banner-preview";

export function useBannerPreview(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    try {
      const asked = new URLSearchParams(window.location.search).get("banner");
      if (asked === "1") window.sessionStorage.setItem(KEY, "1");
      if (asked === "0") window.sessionStorage.removeItem(KEY);
      setOn(asked === "1" || window.sessionStorage.getItem(KEY) === "1");
    } catch {
      /* private mode: no preview */
    }
  }, []);
  return on;
}

/** The banner asks the Browse map to show a report's spot. */
export const FOCUS_EVENT = "nalu-focus-report";
