import { DOWNTOWN_POINT, KAPOLEI_POINT } from "@/lib/commute-model";
import { honoluluParts } from "@/lib/commute-formatting";
import { plannerClient } from "@/lib/transit-plan.server";
import { sharedTripCheck } from "./home-race.server";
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

/** One real check, put through the central verdict. Null when there is nothing honest to show. */
export async function buildLiveSample(now: Date = new Date()): Promise<LiveSample | null> {
  // The same check the home race uses (same ends, same shared 3-minute result): one TomTom lookup for both.
  const check = await sharedTripCheck(now);
  if (!check) return null;
  const { drive, plan, nowSeconds } = check;
  if (plan.failed) return null;
  // The same expiry the app reads (gtfs_data_expiry): an expired timetable hides the card.
  // If the expiry can't be read, treat it as expired: never vouch for a timetable we can't date.
  const { data: expiry, error: expiryError } = await plannerClient().rpc("gtfs_data_expiry");
  const daysRemaining = Number((expiry ?? [])[0]?.days_remaining);
  const feedExpired = Boolean(expiryError) || !Number.isFinite(daysRemaining) || daysRemaining < 0;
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
 * The shared sample: one cached check for everyone, at most one real check per
 * 15 minutes, run only when somebody asks (no timer), and only 5 AM to 9 PM in
 * Honolulu. A cached reading older than 15 minutes is never returned as current:
 * it is checked again, and when that fails the answer is null (the card hides).
 */
export async function liveSample(deps: Deps = {}): Promise<LiveSample | null> {
  const now = deps.now?.() ?? new Date();
  if (!inSampleHours(honoluluParts(now).hour)) return null;
  const build = deps.build ?? buildLiveSample;
  const load = async () => {
    // A check that just failed isn't repeated for two minutes.
    if (await readShared<boolean>(MISS_KEY, MISS_TTL_S * 1000)) return null;
    const sample = await build(now).catch(() => null);
    if (!sample) await writeShared(MISS_KEY, true, MISS_TTL_S);
    return sample;
  };
  const entry = await sharedAnswer(CACHE_KEY, LIVE_SAMPLE_REFRESH_MS, load);
  if (entry && sampleIsCurrent(entry.value, now.getTime())) return entry.value;
  if (!entry) return null;
  // Cached, but its reading (the drive time can be a few minutes older than the cache) is now past
  // 15 minutes: one fresh check, never the old reading.
  const fresh = await load();
  if (!fresh) return null;
  await writeShared(CACHE_KEY, fresh, Math.ceil(LIVE_SAMPLE_REFRESH_MS / 1000));
  return sampleIsCurrent(fresh, now.getTime()) ? fresh : null;
}
