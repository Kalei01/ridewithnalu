import { honoluluParts } from "@/lib/commute-formatting";
import { checkTripNow } from "./home-race.server";
import {
  PICKER_DAILY_CAP,
  PICKER_PAIR_REFRESH_MS,
  PICKER_STALE_MAX_MS,
  composeLiveSample,
  inSampleHours,
  sampleAgeMinutes,
  type LiveSample,
} from "./live-sample";
import { liveSample, sharedSample, timetableExpired } from "./live-sample.server";
import { readShared, writeShared } from "./shared-cache.server";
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
  /** Daily cap on fresh checks (tests lower it). */
  cap?: number;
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
 * Counts one fresh picker check against today's island-wide cap (the shared edge cache, keyed by the
 * Honolulu date; best effort, a lost update can only let a few extra through). False once spent.
 */
export async function takePickerCheck(now: Date, cap: number = PICKER_DAILY_CAP): Promise<boolean> {
  const key = `commute-now-cap-v1:${new Date(now.getTime() - 10 * 3600_000).toISOString().slice(0, 10)}`;
  const used = (await readShared<number>(key, 24 * 3600_000))?.value ?? 0;
  if (used >= cap) return false;
  await writeShared(key, used + 1, 24 * 3600);
  return true;
}

/** The pair's last good answer, if it is no more than 60 minutes old by its own reading time. */
async function lastAnswer(key: string, now: Date): Promise<LiveSample | null> {
  const entry = await readShared<LiveSample>(`${key}:last`, PICKER_STALE_MAX_MS);
  const age = entry ? now.getTime() - entry.value.checkedAt : Infinity;
  return entry && age <= PICKER_STALE_MAX_MS ? entry.value : null;
}

/**
 * The picker's answer for one pair. Only ids on the fixed lists are served (null = refuse, the
 * endpoint answers 400). Kapolei to Downtown is the home page's existing shared check; every other
 * pair is cached 30 minutes, checked once at a time, and a failure is not retried for two minutes.
 * Fresh checks of those pairs are capped per day island-wide (TomTom free quota): once the cap is
 * spent, or a check fails, the pair's last answer is served while it is at most 60 minutes old
 * (`aged`, with its real age on the sample); never older. Outside 5 AM to 9 PM nothing is checked.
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
  if (isSharedCheckPair(pair.area.id, pair.destination.id)) {
    const shared = await (deps.shared ?? (() => liveSample({ now: () => now })))();
    return shared ? { state: "ok", sample: shared } : null;
  }
  const key = pairCacheKey(pair.area.id, pair.destination.id);
  const build = deps.build ?? buildPair;
  const sample = await sharedSample(
    { cache: key, miss: `${key}:miss` },
    async (at) => {
      // Only a real new TomTom check spends the day's allowance.
      if (!(await takePickerCheck(at, deps.cap))) return null;
      const fresh = await build(pair.area.id, pair.destination.id, at);
      if (fresh) await writeShared(`${key}:last`, fresh, PICKER_STALE_MAX_MS / 1000);
      return fresh;
    },
    now,
    PICKER_PAIR_REFRESH_MS,
  );
  if (sample) return withAge(sample, now);
  const last = await lastAnswer(key, now);
  return last ? withAge(last, now) : null;
}

const withAge = (sample: LiveSample, now: Date): CommuteNowResponse => ({
  state: "ok",
  sample,
  ...(sampleAgeMinutes(sample, now.getTime()) > 15 ? { aged: true as const } : {}),
});
