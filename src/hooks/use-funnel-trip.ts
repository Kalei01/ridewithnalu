import { useEffect, useRef } from "react";
import { funnelAnswer, funnelStep } from "@/lib/funnel";
import { advanceFunnelTrip, initialFunnelTrip } from "@/lib/funnel-trip";

/**
 * Anonymous funnel counts for one trip lookup: it started, and an answer
 * appeared (with how many seconds that took). The destination is only used to
 * tell one lookup from the next; it is never sent anywhere.
 */
export function useFunnelTrip(destinationKey: string | null, loading: boolean, answered: boolean) {
  const trip = useRef(initialFunnelTrip);
  useEffect(() => {
    const next = advanceFunnelTrip(trip.current, destinationKey, loading, answered, Date.now());
    trip.current = next.state;
    if (next.tried) funnelStep("trip_tried");
    if (next.seconds !== null) funnelAnswer(next.seconds);
  }, [destinationKey, loading, answered]);
}
