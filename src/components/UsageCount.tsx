import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { roundedUsage, usageLine } from "@/lib/home/usage-count";

/**
 * "120+ trips checked on Nalu this week": a real, rounded-down weekly count.
 * Renders nothing until the number is known, and nothing at all when it is
 * small or unreadable. It sits below the live card, so it can never move
 * anything on the first screen.
 */
export function UsageCount({ className = "" }: { className?: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const { data } = useQuery({
    queryKey: ["home-usage"],
    enabled: ready,
    queryFn: async () => {
      const response = await fetch("/api/public/home-usage", {
        headers: { accept: "application/json" },
      });
      if (!response.ok) throw new Error(`home-usage ${response.status}`);
      return ((await response.json()) as { count: number | null }).count;
    },
    staleTime: 60 * 60_000,
    retry: 0,
  });
  const rounded = roundedUsage(data);
  if (rounded === null) return null;
  return <p className={`text-sm text-muted-foreground ${className}`}>{usageLine(rounded)}</p>;
}
