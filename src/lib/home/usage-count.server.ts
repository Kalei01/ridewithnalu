import { sharedAnswer } from "./shared-cache.server";
import { USAGE_REFRESH_MS, roundedUsage, weeklyAnswers } from "./usage-count";

const CACHE_KEY = "home-usage-v1";

/** Reads the aggregate (service role, same RPC the Dev panel uses). Never returns anything per person. */
async function readWeekly(): Promise<number | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const rpc = supabaseAdmin.rpc.bind(supabaseAdmin) as unknown as (
    name: string,
  ) => Promise<{ data: unknown; error: unknown }>;
  const { data, error } = await rpc("funnel_stats");
  return error ? null : weeklyAnswers(data);
}

/**
 * The rounded-down weekly count, or null (hide the line). One database read per
 * hour for everyone; a failed read is not cached as a number.
 */
export async function weeklyUsage(read: () => Promise<number | null> = readWeekly) {
  const entry = await sharedAnswer<number>(CACHE_KEY, USAGE_REFRESH_MS, () =>
    read().catch(() => null),
  );
  return entry ? roundedUsage(entry.value) : null;
}
