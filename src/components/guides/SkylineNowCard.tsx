import {
  nyeSkylineNoticeAt,
  nyeSkylineScheduleGapAt,
  NYE_SKYLINE_NOTICE,
  NYE_SKYLINE_LIMITATION,
  NYE_SKYLINE_LINK,
} from "@/lib/skyline/new-year-service";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { clockFromSeconds, honoluluSeconds } from "@/lib/commute-formatting";
import { formatDriveMinutes } from "@/lib/drive/traffic-summary";
import { markWelcomeSeen } from "@/lib/welcome-seen";
import {
  SKYLINE_CENTRAL_NAME,
  SKYLINE_NOW_REFRESH_MS,
  answerFor,
  hoursLine,
  tomorrowSentence,
  type SkylineNowAnswer,
  type SkylineNowData,
  type SkylineTrain,
} from "@/lib/skyline/skyline-now";

/** Tallest real state (running: two direction rows, note, alerts link, button) so the answer arriving never moves what is below. */
const MIN_HEIGHT = "min-h-[27rem]";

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
            {answer.nextMinutes === null
              ? "No more trains leave Pearl Highlands today; the last ones are still on the line."
              : answer.nextMinutes <= 0
                ? "A train leaves Pearl Highlands now."
                : `Next train from Pearl Highlands in ${formatDriveMinutes(answer.nextMinutes)}.`}
          </p>
        </>
      );
    case "not-yet":
      return (
        <>
          <p className="text-2xl font-black leading-8">Not yet.</p>
          <p className="mt-1 text-base leading-7 text-muted-foreground">
            The first train of the day leaves at {clockFromSeconds(answer.startSeconds)}, in{" "}
            {formatDriveMinutes(answer.minutesUntil)}.
          </p>
        </>
      );
    case "ended":
      return (
        <>
          <p className="text-2xl font-black leading-8">No. Today's service is over.</p>
          <p className="mt-1 text-base leading-7 text-muted-foreground">
            The last train has reached the end of the line. {tomorrowSentence(answer.tomorrow)}
          </p>
        </>
      );
    case "no-service-today":
      return (
        <p className="text-lg font-bold leading-7">
          Today's timetable lists no Skyline trips. Check the official Skyline site before you go.{" "}
          {tomorrowSentence(answer.tomorrow)}
        </p>
      );
    default:
      return null;
  }
}

/**
 * "Is Skyline running right now": answered from the published timetable, labelled as the
 * schedule (not train tracking). Everything time-sensitive is worked out in the browser from a
 * two-minute shared reading, so the server HTML carries the question, the usual hours and no
 * live numbers. The card keeps one height while loading so nothing below it moves.
 */
export function SkylineNowCard({ refTag }: { refTag: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const query = useSkylineNow(ready);
  const nowMs = useTick(20_000);
  const holidayNotice = ready && nyeSkylineNoticeAt(new Date(nowMs));
  const holidayGap = ready && nyeSkylineScheduleGapAt(new Date(nowMs));
  const data = query.data;
  const answer = data ? answerFor(data, nowMs, honoluluSeconds(new Date(nowMs))) : null;
  const refetch = query.refetch;
  const needsRefresh = answer?.state === "refresh" || answer?.state === "stale";
  useEffect(() => {
    if (needsRefresh) void refetch();
  }, [needsRefresh, refetch]);

  const shown = answer && !needsRefresh && !holidayGap ? answer : null;
  const failed = ready && !query.isLoading && !query.isFetching && !shown;
  // With no answer: if the card is already on screen keep its space (one calm line); if it is
  // still below the screen, collapse quietly. null = not decided yet.
  const box = useRef<HTMLElement>(null);
  const [keepSpace, setKeepSpace] = useState<boolean | null>(null);
  useEffect(() => {
    if (!failed) return setKeepSpace(null);
    const top = box.current?.getBoundingClientRect().top;
    setKeepSpace(top !== undefined && top < window.innerHeight);
  }, [failed]);
  const reserve = !holidayGap && (holidayNotice || !failed || keepSpace !== false);

  return (
    <section
      ref={box}
      aria-labelledby="skyline-now-heading"
      className={`sg-card grid content-start gap-3 p-4 sm:p-5 ${reserve ? MIN_HEIGHT : ""}`}
    >
      <h2
        id="skyline-now-heading"
        className="text-sm font-bold uppercase tracking-[0.14em] text-muted-foreground"
      >
        Is Skyline running right now?
      </h2>
      <p className="text-base leading-7">
        <span className="font-bold">
          {holidayNotice
            ? NYE_SKYLINE_NOTICE
            : data
              ? hoursLine(data)
              : "Hours come from today's published timetable."}
        </span>{" "}
        <a href="#know" className="font-medium text-primary underline underline-offset-4">
          More below
        </a>
      </p>
      {holidayNotice && (
        <p className="text-base leading-7 text-muted-foreground">
          {NYE_SKYLINE_LIMITATION}{" "}
          <a href={NYE_SKYLINE_LINK} className="font-medium text-primary underline">
            Official Skyline info
          </a>
          .
        </p>
      )}
      {holidayGap ? (
        <>
          <p className="text-lg font-bold">
            Extended service announced; exact extra departure times are not available here.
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
      ) : shown ? (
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
            Scheduled, not live tracking. Today's timetable, read at{" "}
            {clockFromSeconds(data?.checkedSeconds)} Hawaiʻi time. Times are for{" "}
            {SKYLINE_CENTRAL_NAME}.
          </p>
          <a
            href="https://www.honolulutransit.org/"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center text-base font-medium text-primary underline underline-offset-4"
          >
            Delays or service alerts: honolulutransit.org
          </a>
          <a
            href={`/?ref=${refTag}`}
            onClick={markWelcomeSeen}
            className="liquid-primary-action flex min-h-12 items-center justify-center gap-1 rounded-xl px-4 text-center text-base font-bold"
          >
            Check your own trip
            <ChevronRight aria-hidden="true" className="size-4" />
          </a>
        </>
      ) : failed ? (
        <p className="text-base leading-7 text-muted-foreground">
          Today's timetable could not be read just now. Check honolulutransit.org for today's hours.
        </p>
      ) : (
        <p className="text-base leading-7 text-muted-foreground">Checking today's timetable.</p>
      )}
    </section>
  );
}
