import { Bus, Car, ChevronRight, TrainFront } from "lucide-react";
import { formatDriveMinutes } from "@/lib/drive/traffic-summary";
import { sampleClock, sampleIsAged, type LiveSample } from "@/lib/home/live-sample";
import { SourcesLine } from "@/components/SourcesLine";

const ICONS = { drive: Car, skyline: TrainFront, bus: Bus } as const;
const TITLES = { drive: "Drive", skyline: "Skyline", bus: "Bus" } as const;
export const OPEN_BUTTON =
  "mt-3 inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-full bg-primary px-5 text-base font-bold text-primary-foreground transition active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100";

/**
 * One checked answer (the central verdict's pick, reason and the three rows), with its age.
 * Shown by the commute picker, and by the app while its own full check is still running.
 */
export function SampleAnswer({
  sample,
  nowMs,
  startNote,
  parkRideNote,
  openHref,
  onOpen,
}: {
  sample: LiveSample;
  nowMs: number;
  /** Small line under the age, e.g. the stand-in start the picker used. */
  startNote?: string | null | undefined;
  parkRideNote?: string | undefined;
  /** When set, shows "Open in Nalu" (the picker); the app's own preview has none. */
  openHref?: string | null | undefined;
  onOpen?: (() => void) | undefined;
}) {
  // Older than 15 minutes: shown for how things compared then, never as a current pick.
  const aged = sampleIsAged(sample, nowMs);
  const asOf = sampleClock(sample.checkedAt);
  const confident = sample.pick !== null && !aged;
  return (
    <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
      {openHref ? null : (
        <p className="text-xs text-muted-foreground">
          {sample.from} → {sample.to}
        </p>
      )}
      {startNote ? (
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{startNote}</p>
      ) : null}
      {confident ? (
        <p className="mt-2 text-lg font-black leading-6">
          Nalu says: {TITLES[sample.pick as keyof typeof TITLES]}
          {sample.reason ? (
            <span className="mt-0.5 block text-base font-medium leading-6 text-muted-foreground">
              {sample.reason}
            </span>
          ) : null}
        </p>
      ) : (
        <p className="mt-2 text-base leading-6 text-muted-foreground">
          {sample.driveSource === "mapbox" || sample.rows.some((r) => r.empty === "unchecked")
            ? "Traffic data is thin right now, so Nalu won’t pick."
            : aged
              ? `This check is from ${asOf}, so Nalu won’t pick from it. Here is how they compared.`
              : `${(sample.reason ?? "Too close to call right now").replace(/[.\s]+$/, "")}. Here is how they compare.`}
        </p>
      )}
      <ul className="mt-3 grid gap-1.5">
        {sample.rows.map((row) => {
          const Icon = ICONS[row.key];
          const isPick = confident && sample.pick === row.key;
          return (
            <li
              key={row.key}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3 ${
                isPick ? "bg-[var(--color-recommended)]/12" : "bg-white/[0.04]"
              }`}
            >
              <Icon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
              <span className="flex-1 text-base font-bold">
                {row.withCar ? "Drive + " : ""}
                {TITLES[row.key]}
                {row.withBus ? " + bus" : ""}
              </span>
              <span className="text-base font-bold tabular-nums">
                {row.minutes !== null
                  ? `${formatDriveMinutes(row.minutes)}${aged && row.key !== "drive" ? " at " + asOf : ""}`
                  : row.empty === "unchecked"
                    ? "Can’t check"
                    : "No trip now"}
              </span>
            </li>
          );
        })}
      </ul>
      {parkRideNote && sample.rows.some((row) => row.key === "skyline" && row.withCar) ? (
        <p className="mt-2 text-sm leading-5 text-muted-foreground">{parkRideNote}</p>
      ) : null}
      <SourcesLine
        lead={
          aged
            ? `As of ${asOf}: drive was live road time then (parking not included); Skyline and bus times are from that check and may already have left.`
            : "Drive is live road time (parking not included); Skyline and bus follow the timetable."
        }
        checkedAt={sample.checkedAt}
        nowMs={nowMs}
        driveProvider={sample.driveSource}
        showLink={!openHref}
        className="mt-2"
      />
      {openHref ? (
        <a href={openHref} onClick={onOpen} className={OPEN_BUTTON}>
          Open in Nalu
          <ChevronRight aria-hidden="true" className="size-4" />
        </a>
      ) : null}
    </div>
  );
}
