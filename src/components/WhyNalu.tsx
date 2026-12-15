import type { ReactNode } from "react";

/**
 * Why Nalu, answered where a visitor decides. Each line states what Nalu does (central verdict reason,
 * leave-time alerts and the traffic-delay note, drive + Skyline + bus rows). No claim about what other apps lack.
 * Icons are small inline SVGs in the app's line style (24 grid, 1.75 stroke, currentColor); the third echoes
 * the map's car / rail / bus colours.
 */
const svgProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  className: "size-[1.15rem]",
} as const;

/** One row picked from three, with the reason. */
function PickIcon() {
  return (
    <svg {...svgProps}>
      <rect x="3" y="3" width="18" height="7" rx="3.5" />
      <path d="m7 6.5 1.6 1.6L11.5 5" />
      <path d="M14.5 6.5H17" opacity="0.6" />
      <rect x="3" y="13" width="18" height="3.5" rx="1.75" opacity="0.4" />
      <rect x="3" y="19" width="18" height="2.5" rx="1.25" opacity="0.25" />
    </svg>
  );
}

/** A clock with two small alert marks. */
function LeaveIcon() {
  return (
    <svg {...svgProps}>
      <circle cx="12" cy="13.5" r="6.5" />
      <path d="M12 10.5v3.2l2 1.3" />
      <path d="M3.5 7.5A5 5 0 0 1 6.2 4M20.5 7.5A5 5 0 0 0 17.8 4" />
    </svg>
  );
}

/** Car to Skyline to bus: three stops on one line. */
function MixIcon() {
  return (
    <svg {...svgProps}>
      <path d="M6.5 12h3M14.5 12h3" />
      <circle cx="4" cy="12" r="2.4" fill="var(--nh-car, currentColor)" stroke="none" />
      <rect
        x="9.6"
        y="9.6"
        width="4.8"
        height="4.8"
        rx="1.4"
        fill="var(--nh-rail, currentColor)"
        stroke="none"
      />
      <circle cx="20" cy="12" r="2.4" fill="var(--nh-bus, currentColor)" stroke="none" />
    </svg>
  );
}

const POINTS: readonly { icon: ReactNode; lead: string; body: string }[] = [
  {
    icon: <PickIcon />,
    lead: "One pick, with the reason.",
    body: "Drive, TheBus or Skyline, like “Drive gets you there about 36 min sooner.”",
  },
  {
    icon: <LeaveIcon />,
    lead: "Knows when to leave.",
    body: "Can nudge you when it’s time to go, and tell you when traffic is slowing your drive.",
  },
  {
    icon: <MixIcon />,
    lead: "Plans the mix in one trip.",
    body: "Drive to a Skyline station, ride, then a bus for the last stretch.",
  },
];

export function WhyNalu({ className = "" }: { className?: string }) {
  return (
    <ul className={`grid gap-2.5 ${className}`}>
      {POINTS.map(({ icon, lead, body }) => (
        <li key={lead} className="flex items-start gap-2.5">
          <span className="mt-px flex size-7 shrink-0 items-center justify-center rounded-lg border border-[var(--nh-line)] bg-[var(--nh-card)] text-[var(--nh-car)]">
            {icon}
          </span>
          <p className="text-[0.8125rem] leading-[1.35] text-muted-foreground">
            <strong className="font-bold text-foreground">{lead}</strong> {body}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** The one-line version, set as a quiet callout above a guide's picker. */
export const WHY_NALU_LINE =
  "Nalu compares driving, TheBus and Skyline live for your trip and picks one, with the reason.";
