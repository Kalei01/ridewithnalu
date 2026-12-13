import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { clockFromSeconds, honoluluSeconds } from "@/lib/commute-formatting";
import { markWelcomeSeen } from "@/lib/welcome-seen";
import {
  SKYLINE_CENTRAL_NAME,
  SKYLINE_NOW_REFRESH_MS,
  answerFor,
  type SkylineNowAnswer,
  type SkylineNowData,
  type SkylineTrain,
} from "@/lib/skyline/skyline-now";

const MIN_HEIGHT = "min-h-[16rem]";

function useSkylineNow(enabled: boolean) {
  return useQuery({
    queryKey: ["skyline-now"],
    enabled,
    queryFn: async () => {
      const response = await fetch("/api/public/skyline-now", {
        headers: { accept: "application/json" },
      });
      if (!response.ok) throw new Error(`skyline-now ${response.status}`);
      return (await response.json()) as SkylineNowData;
    },
    staleTime: SKYLINE_NOW_REFRESH_MS / 2,
    refetchInterval: SKYLINE_NOW_REFRESH_MS,
    refetchIntervalInBackground: false,
    retry: 0,
  });
}

function useTick(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(timer);
  }, [ms]);
  return now;
}

const times = (trains: SkylineTrain[], toward: SkylineTrain["toward"]) =>
  trains
    .filter((train) => train.toward === toward)
    .slice(0, 3)
    .map((train) => clockFromSeconds(train.departSeconds))
    .join(", ");

function Headline({ answer }: { answer: SkylineNowAnswer }) {
  switch (answer.state) {
    case "running":
      return (
        <>
          <p className="text-2xl font-black leading-8">Yes, Skyline is running.</p>
          <p className="mt-1 text-base leading-7 text-muted-foreground">
            {answer.nextMinutes <= 0
              ? "A train leaves Pearl Highlands now."
              : `Next train from Pearl Highlands in ${answer.nextMinutes} min.`}
          </p>
        </>
      );
    case "not-yet":
      return (
        <>
          <p className="text-2xl font-black leading-8">Not yet. Skyline has not started today.</p>
          <p className="mt-1 text-base leading-7 text-muted-foreground">
            The first train reaches Pearl Highlands at {clockFromSeconds(answer.firstSeconds)}, in{" "}
            {answer.minutesUntil} min.
          </p>
        </>
      );
    case "ended":
      return (
        <>
          <p className="text-2xl font-black leading-8">No. Today's trains have finished.</p>
          <p className="mt-1 text-base leading-7 text-muted-foreground">
            No more trains leave Pearl Highlands today. Service starts again tomorrow; see the hours
            below.
          </p>
        </>
      );
    case "no-service-today":
      return (
        <p className="text-lg font-bold leading-7">
          Today's timetable lists no Skyline trips. Check the official Skyline site before you go.
        </p>
      );
    default:
      return null;
  }
}

/**
 * "Is Skyline running right now": answered from today's published timetable, labelled as the
 * schedule (not train tracking). Everything time-sensitive is worked out in the browser from a
 * two-minute shared reading, so the server HTML carries the question and no numbers.
 */
export function SkylineNowCard({ refTag }: { refTag: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const query = useSkylineNow(ready);
  const nowMs = useTick(20_000);
  const data = query.data;
  const answer = data ? answerFor(data, nowMs, honoluluSeconds(new Date(nowMs))) : null;
  const refetch = query.refetch;
  const needsRefresh = answer?.state === "refresh" || answer?.state === "stale";
  useEffect(() => {
    if (needsRefresh) void refetch();
  }, [needsRefresh, refetch]);

  const unavailable = ready && !query.isLoading && (!answer || needsRefresh) && !query.isFetching;
  const shown = answer && answer.state !== "refresh" && answer.state !== "stale" ? answer : null;

  return (
    <section
      aria-labelledby="skyline-now-heading"
      className={`sg-card grid gap-3 p-4 sm:p-5 ${shown || !unavailable ? MIN_HEIGHT : ""}`}
    >
      <h2
        id="skyline-now-heading"
        className="text-sm font-bold uppercase tracking-[0.14em] text-muted-foreground"
      >
        Is Skyline running right now?
      </h2>
      {shown ? (
        <>
          <div>
            <Headline answer={shown} />
          </div>
          {shown.state === "running" ? (
            <dl className="grid gap-2 text-base leading-6">
              <div>
                <dt className="font-semibold">To East Kapolei (Kualakaʻi)</dt>
                <dd className="text-muted-foreground">
                  {times(shown.next, "kapolei") || "No more today"}
                </dd>
              </div>
              <div>
                <dt className="font-semibold">To Kalihi Transit Center (Kahauiki)</dt>
                <dd className="text-muted-foreground">
                  {times(shown.next, "kalihi") || "No more today"}
                </dd>
              </div>
            </dl>
          ) : null}
          <p className="text-sm leading-5 text-muted-foreground">
            Scheduled, not live tracking. From today's timetable at {SKYLINE_CENTRAL_NAME}, read at{" "}
            {clockFromSeconds(data?.checkedSeconds)} Hawaiʻi time. For delays or service alerts, see{" "}
            <a
              href="https://www.honolulutransit.org/"
              rel="noopener noreferrer"
              className="font-medium text-primary underline underline-offset-4"
            >
              honolulutransit.org
            </a>
            .
          </p>
          <a
            href={`/?ref=${refTag}`}
            onClick={markWelcomeSeen}
            className="liquid-primary-action flex min-h-12 items-center justify-center gap-1 rounded-xl px-4 text-center text-base font-bold"
          >
            Check your own trip
            <ChevronRight aria-hidden="true" className="size-4" />
          </a>
        </>
      ) : unavailable ? (
        <p className="text-base leading-7 text-muted-foreground">
          Today's timetable could not be read just now. The hours below are the usual ones.
        </p>
      ) : (
        <p className="text-base leading-7 text-muted-foreground">Checking today's timetable.</p>
      )}
    </section>
  );
}
