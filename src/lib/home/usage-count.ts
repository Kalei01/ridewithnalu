/**
 * The honest "N trips checked on Nalu this week" line.
 * The number is the funnel's `answer_shown` count for the last 7 days (an
 * answer actually appeared on someone's screen), read from the anonymous
 * funnel_counts table. It is only ever rounded DOWN, and it is not shown at
 * all while it is small.
 */
export const USAGE_MIN_TO_SHOW = 50;
/** Longest the count is reused before it is read again (the page may show it for a bit longer). */
export const USAGE_REFRESH_MS = 60 * 60_000;

/** Rounds down to a clean figure: tens under 1,000, hundreds under 10,000, then thousands. Null when too small or unreadable. */
export function roundedUsage(count: unknown): number | null {
  if (typeof count !== "number" || !Number.isFinite(count) || count < USAGE_MIN_TO_SHOW)
    return null;
  const whole = Math.floor(count);
  const step = whole < 1000 ? 10 : whole < 10_000 ? 100 : 1000;
  return Math.floor(whole / step) * step;
}

/** The weekly answer count out of the funnel_stats result (the only field read from it). */
export function weeklyAnswers(stats: unknown): number | null {
  const steps = (stats as { steps_week?: Record<string, unknown> } | null)?.steps_week;
  const value = Number(steps?.["answer_shown"]);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function usageLine(rounded: number): string {
  return `${rounded.toLocaleString("en-US")}+ trips checked on Nalu this week`;
}
