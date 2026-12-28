import { useEffect, useState } from "react";

/** Josh's preview of the split traffic card: "/?split=1" (tab only; "?split=0" ends it). */
const KEY = "nalu-split-preview";

export function useSplitPreview(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    try {
      const asked = new URLSearchParams(window.location.search).get("split");
      if (asked === "1") window.sessionStorage.setItem(KEY, "1");
      if (asked === "0") window.sessionStorage.removeItem(KEY);
      setOn(asked === "1" || window.sessionStorage.getItem(KEY) === "1");
    } catch {
      /* private mode: no preview */
    }
  }, []);
  return on;
}
