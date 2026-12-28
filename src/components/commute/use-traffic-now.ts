import { useQuery } from "@tanstack/react-query";
import { getTrafficNow } from "@/lib/traffic-now.functions";

const KEEP_MS = 15 * 60_000;

/** One shared read for the banner and the Browse map. */
export function useTrafficNow(enabled = true) {
  const query = useQuery({
    queryKey: ["traffic-now"],
    queryFn: () => getTrafficNow(),
    enabled,
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
  // A failed update keeps the last list only briefly, on the banner and the map alike.
  const expired = query.isError && Date.now() - query.dataUpdatedAt > KEEP_MS;
  return { ...query, data: expired ? undefined : query.data };
}
