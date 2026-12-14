import type { PlanWithStops, TripPlanInput } from "@/lib/transit-plan.functions";

/**
 * A link trip's search sent the moment the rider's start is known, before the phone has found the
 * trip's transit stops (the server finds them itself, with the same searches). When the phone's
 * own trip search then runs, it takes this answer if it is for exactly the same question and the
 * stops the server used are the stops the phone found; otherwise it searches as usual. So the
 * answer is never different from the normal path, only earlier.
 */
const MAX_AGE_MS = 60_000;

type Slot = { input: TripPlanInput; startedAt: number; answer: Promise<PlanWithStops | null> };
let slot: Slot | null = null;

/** The same question, ignoring the three fields that carry the stops. */
export function sameQuestion(a: TripPlanInput, b: TripPlanInput): boolean {
  const bare = (x: TripPlanInput) =>
    JSON.stringify({
      ...x,
      homeStopId: "",
      destStopId: "",
      arrivalStationId: null,
      resolveStops: false,
    });
  return bare(a) === bare(b);
}

/** Sends the early search (once; a newer one replaces an older). A failure only means no early answer. */
export function startEarlyPlan(
  input: TripPlanInput,
  send: (input: TripPlanInput) => Promise<PlanWithStops>,
  nowMs = Date.now(),
) {
  slot = { input, startedAt: nowMs, answer: send(input).catch(() => null) };
}

/**
 * The early answer for this exact search, or null. Used once; waits for it if it is still on its
 * way. Null whenever it doesn't match, failed, ran over budget, or used different stops.
 */
export async function takeEarlyPlan(
  real: TripPlanInput,
  nowMs = Date.now(),
): Promise<PlanWithStops | null> {
  const mine = slot;
  if (!mine) return null;
  if (nowMs - mine.startedAt > MAX_AGE_MS) {
    slot = null;
    return null;
  }
  if (!sameQuestion(mine.input, real)) return null;
  slot = null;
  const answer = await mine.answer;
  if (!answer || answer.failed || answer.overBudget || !answer.resolvedStops) return null;
  const sameStops =
    answer.resolvedStops.homeStopId === real.homeStopId &&
    answer.resolvedStops.destStopId === real.destStopId &&
    real.arrivalStationId === real.homeStopId;
  return sameStops ? answer : null;
}

/** Forget any early search (tests). */
export function clearEarlyPlan() {
  slot = null;
}
