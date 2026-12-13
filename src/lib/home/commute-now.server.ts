import { honoluluParts } from "@/lib/commute-formatting";
import { checkTripNow } from "./home-race.server";
import { composeLiveSample, inSampleHours, type LiveSample } from "./live-sample";
import { liveSample, sharedSample, timetableExpired } from "./live-sample.server";
import {
  isSharedCheckPair,
  pairCacheKey,
  parsePickerPair,
  type CommuteNowResponse,
} from "./commute-picker";

type Deps = {
  now?: () => Date;
  /** One real check of a pair (tests replace it). */
  build?: (areaId: string, destinationId: string, now: Date) => Promise<LiveSample | null>;
  /** The home page's shared Kapolei to downtown sample (tests replace it). */
  shared?: () => Promise<LiveSample | null>;
};

/** One real check of a picker pair, through the same checkTripNow + composeLiveSample (central verdict). */
async function buildPair(
  areaId: string,
  destinationId: string,
  now: Date,
): Promise<LiveSample | null> {
  const pair = parsePickerPair(areaId, destinationId);
  if (!pair) return null;
  const from = { name: pair.area.spot, lat: pair.area.lat, lon: pair.area.lon };
  const to = { name: pair.destination.name, lat: pair.destination.lat, lon: pair.destination.lon };
  const check = await checkTripNow(from, to, now);
  const { drive, plan, nowSeconds } = check;
  if (plan.failed) return null;
  return composeLiveSample({
    drive,
    options: plan.options,
    skylineUnchecked: plan.unchecked.skyline,
    busUnchecked: plan.unchecked.bus,
    feedExpired: await timetableExpired(),
    from: { ...from, name: pair.area.label },
    to,
    nowMs: now.getTime(),
    nowSeconds,
  });
}

/**
 * The picker's answer for one pair. Only ids on the fixed lists are served (null = refuse, the
 * endpoint answers 400). Kapolei to Downtown is the home page's existing shared check; every other
 * pair is cached 15 minutes, checked once at a time, and a failure is not retried for two minutes.
 * Outside 5 AM to 9 PM in Honolulu nothing is checked.
 */
export async function commuteNow(
  from: string | null,
  to: string | null,
  deps: Deps = {},
): Promise<CommuteNowResponse | null | "invalid"> {
  const pair = parsePickerPair(from, to);
  if (!pair) return "invalid";
  const now = deps.now?.() ?? new Date();
  if (!inSampleHours(honoluluParts(now).hour)) return { state: "closed" };
  const sample = isSharedCheckPair(pair.area.id, pair.destination.id)
    ? await (deps.shared ?? (() => liveSample({ now: () => now })))()
    : await sharedSample(
        {
          cache: pairCacheKey(pair.area.id, pair.destination.id),
          miss: `${pairCacheKey(pair.area.id, pair.destination.id)}:miss`,
        },
        (at) => (deps.build ?? buildPair)(pair.area.id, pair.destination.id, at),
        now,
      );
  return sample ? { state: "ok", sample } : null;
}
