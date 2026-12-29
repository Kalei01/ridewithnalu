/** Local-only timer for the first completed lookup of a destination. No coordinates are sent. */
export type FunnelTripState = {
  key: string | null;
  startedAt: number | null;
  completed: boolean;
};

export const initialFunnelTrip: FunnelTripState = {
  key: null,
  startedAt: null,
  completed: false,
};

export function advanceFunnelTrip(
  previous: FunnelTripState,
  key: string | null,
  loading: boolean,
  answered: boolean,
  nowMs: number,
): { state: FunnelTripState; tried: boolean; seconds: number | null } {
  // Reset before observing the new trip, never in a second effect after its timer starts.
  const state = previous.key === key ? previous : { ...initialFunnelTrip, key };
  if (!key || state.completed || (state.startedAt === null && !loading && !answered))
    return { state, tried: false, seconds: null };

  const tried = state.startedAt === null;
  const startedAt = state.startedAt ?? nowMs;
  const completed = !loading && answered;
  return {
    state: { key, startedAt, completed },
    tried,
    seconds: completed ? Math.max(0, nowMs - startedAt) / 1000 : null,
  };
}
