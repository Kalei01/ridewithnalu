import { DOWNTOWN_POINT, KAPOLEI_POINT } from "@/lib/commute-model";
import { honoluluParts } from "@/lib/commute-formatting";
import { plannerClient } from "@/lib/transit-plan.server";
import { sharedTripCheck } from "./trip-check.server";
import { readShared, sharedAnswer, writeShared } from "./shared-cache.server";
import {
  LIVE_SAMPLE_REFRESH_MS,
  composeLiveSample,
  inSampleHours,
  sampleIsCurrent,
  type LiveSample,
} from "./live-sample";

/** The sample trip: Kapolei to downtown, Leave now (the commute Nalu was built for). */
export const SAMPLE_FROM = { name: "Kapolei", ...KAPOLEI_POINT };
export const SAMPLE_TO = { name: "Downtown Honolulu", ...DOWNTOWN_POINT };

const CACHE_KEY = "home-sample-v1";
const MISS_KEY = "home-sample-miss-v1";
/** A failed check isn't repeated for this long, however many people open the page. */
const MISS_TTL_S = 120;

/**
 * The same expiry the app reads (gtfs_data_expiry): an expired timetable hides the answer.
 * If the expiry can't be read, treat it as expired: never vouch for a timetable we can't date.
 */
export async function timetableExpired(): Promise<boolean> {
  const { data: expiry, error: expiryError } = await plannerClient().rpc("gtfs_data_expiry");
  const daysRemaining = Number((expiry ?? [])[0]?.days_remaining);
  return Boolean(expiryError) || !Number.isFinite(daysRemaining) || daysRemaining < 0;
}

/** One real check, put through the central verdict. Null when there is nothing honest to show. */
export async function buildLiveSample(now: Date = new Date()): Promise<LiveSample | null> {
  // The same check the home race uses (same ends, same shared 3-minute result): one TomTom lookup for both.
  const check = await sharedTripCheck(now);
  if (!check) return null;
  const { drive, plan, nowSeconds } = check;
  if (plan.failed) return null;
  const feedExpired = await timetableExpired();
  return composeLiveSample({
    drive,
    options: plan.options,
    skylineUnchecked: plan.unchecked.skyline,
    busUnchecked: plan.unchecked.bus,
    feedExpired,
    from: SAMPLE_FROM,
    to: SAMPLE_TO,
    nowMs: check.checkedAt,
    nowSeconds,
  });
}

type Deps = {
  now?: () => Date;
  build?: (now: Date) => Promise<LiveSample | null>;
};

/**
 * One shared sample per cache key: at most one real check per 15 minutes, run only when somebody
 * asks (no timer), and only 5 AM to 9 PM in Honolulu. A cached reading older than 15 minutes is
 * never returned as current: it is checked again, and when that fails the answer is null.
 * A failed check is not repeated for two minutes. Identical checks in flight are asked once.
 */
export async function sharedSample(
  keys: { cache: string; miss: string },
  build: (now: Date) => Promise<LiveSample | null>,
  now: Date,
  /** How long one check is shared, and how old a reading may be and still be served as current. */
  windowMs: number = LIVE_SAMPLE_REFRESH_MS,
): Promise<LiveSample | null> {
  const isCurrent = (s: LiveSample) =>
    windowMs === LIVE_SAMPLE_REFRESH_MS
      ? sampleIsCurrent(s, now.getTime())
      : now.getTime() - s.checkedAt <= windowMs;
  const load = async () => {
    if (await readShared<boolean>(keys.miss, MISS_TTL_S * 1000)) return null;
    const sample = await build(now).catch(() => null);
    if (!sample) await writeShared(keys.miss, true, MISS_TTL_S);
    return sample;
  };
  const entry = await sharedAnswer(keys.cache, windowMs, load);
  if (entry && isCurrent(entry.value)) return entry.value;
  if (!entry) return null;
  // Cached, but its reading (the drive time can be a few minutes older than the cache) is now past
  // 15 minutes: one fresh check, never the old reading.
  const fresh = await load();
  if (!fresh) return null;
  await writeShared(keys.cache, fresh, Math.ceil(windowMs / 1000));
  return isCurrent(fresh) ? fresh : null;
}

/** The home page's Kapolei to downtown sample (shared with the picker's Kapolei → Downtown pair). */
export async function liveSample(deps: Deps = {}): Promise<LiveSample | null> {
  const now = deps.now?.() ?? new Date();
  if (!inSampleHours(honoluluParts(now).hour)) return null;
  return sharedSample({ cache: CACHE_KEY, miss: MISS_KEY }, deps.build ?? buildLiveSample, now);
}
