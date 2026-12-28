import { useEffect, useState } from "react";

/**
 * Josh's preview of the new home page: open "/?newhome=1" (stays on for that
 * tab; "/?newhome=0" turns it off). Nobody else sees any change.
 */
const KEY = "nalu-home-preview";

export function useHomePreview(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    try {
      const asked = new URLSearchParams(window.location.search).get("newhome");
      if (asked === "1") window.sessionStorage.setItem(KEY, "1");
      if (asked === "0") window.sessionStorage.removeItem(KEY);
      setOn(asked === "1" || window.sessionStorage.getItem(KEY) === "1");
    } catch {
      /* private mode: no preview */
    }
  }, []);
  return on;
}
