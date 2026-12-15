import { useEffect, useMemo, useRef, useState } from "react";
import { CloudRain, Car, TrainFront } from "lucide-react";
import { prefersReducedMotion } from "@/lib/motion";
import {
  featuredTraffic,
  stripItems,
  trainPositions,
  type StripItem,
  type TrainPosition,
} from "@/lib/home/home-now";
import { homeLineFor } from "@/lib/home/home-line";
import { COAST_PATH, SKYLINE_LENGTH, SKYLINE_PATH, SKYLINE_STATIONS } from "./island-data";
import { OAHU_VIEW, projectPoint } from "./island-projection";
import { honoluluNowSeconds, useHomeLive } from "./use-home-live";

type XY = [number, number];
type View = [number, number, number, number];

const VIEW: View = [0, 0, OAHU_VIEW.width, OAHU_VIEW.height];

const PLACES: Array<{
  name: string;
  lat: number;
  lon: number;
  big?: boolean;
  anchor?: "start" | "middle" | "end";
}> = [
  { name: "Kapolei", lat: 21.352, lon: -158.09, anchor: "end" },
  { name: "Honolulu", lat: 21.292, lon: -157.862, big: true, anchor: "start" },
  { name: "Kāneʻohe", lat: 21.418, lon: -157.815, anchor: "end" },
  { name: "North Shore", lat: 21.6, lon: -158.03, anchor: "middle" },
];

const project = ([lat, lon]: [number, number]): XY => projectPoint(lat, lon);
const pointsAttr = (points: XY[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Train positions as scheduled, every second (every 30 s, without gliding, under reduced motion). */
function useTrains(): { trains: TrainPosition[]; ready: boolean } {
  const { data } = useHomeLive();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(
      () => setNow(Date.now()),
      prefersReducedMotion() ? 30_000 : 1_000,
    );
    return () => window.clearInterval(timer);
  }, []);
  const trains = useMemo(
    () =>
      data?.skyline
        ? trainPositions(data.skyline, SKYLINE_STATIONS, honoluluNowSeconds(data, now))
        : [],
    [data, now],
  );
  return { trains, ready: Boolean(data?.skyline) };
}

function minutesAgo(fromMs: number) {
  const minutes = Math.floor((Date.now() - fromMs) / 60_000);
  return minutes < 1 ? "checked just now" : `checked ${minutes} min ago`;
}

/**
 * The live island: Oʻahu from real coastline data, Skyline trains where the
 * timetable puts them and H-1 tinted by one live traffic check, with what is live listed
 * under it. Loaded only when it scrolls near.
 */
export default function LiveIsland() {
  const { data: live } = useHomeLive();
  const { trains, ready: trainsReady } = useTrains();
  const railRef = useRef<SVGPathElement | null>(null);
  const [railReady, setRailReady] = useState(false);
  useEffect(() => setRailReady(Boolean(railRef.current)), []);

  const traffic = live ? featuredTraffic(live, honoluluNowSeconds(live)) : null;
  const road = useMemo(() => (traffic ? traffic.path.map(project) : []), [traffic]);
  const slow = useMemo(
    () =>
      traffic
        ? traffic.sections.map((s) => ({ severity: s.severity, points: s.path.map(project) }))
        : [],
    [traffic],
  );
  const onH1 = traffic?.corridor ? /\bH-1\b/.test(traffic.corridor) : false;
  const zoom = OAHU_VIEW.width / VIEW[2];
  // Keep labels and markers the same size on screen.
  const size = (units: number) => units / zoom;

  return (
    <div>
      <div className="nh-island-card">
        <svg
          className="nh-island"
          viewBox={VIEW.join(" ")}
          role="img"
          aria-label={`Map of Oʻahu with the Skyline line${trainsReady ? ` and ${trains.length} train${trains.length === 1 ? "" : "s"} on it as scheduled` : ""}${traffic ? ", and live traffic between Kapolei and town" : ""}.`}
        >
          <defs>
            <linearGradient id="nh-land-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--nh-land)" />
              <stop offset="1" stopColor="var(--nh-land-2)" />
            </linearGradient>
          </defs>
          <path className="nh-coast-glow" d={COAST_PATH} />
          <path className="nh-land" d={COAST_PATH} />
          {PLACES.map((place) => {
            const [x, y] = projectPoint(place.lat, place.lon);
            return (
              <text
                key={place.name}
                x={x}
                y={y}
                textAnchor={place.anchor ?? "middle"}
                className={place.big ? "nh-place nh-place--big" : "nh-place"}
                style={{ fontSize: size(place.big ? 19 : 17) }}
              >
                {place.name}
              </text>
            );
          })}

          {road.length > 1 && (
            <g aria-hidden="true">
              <polyline
                className="nh-road"
                points={pointsAttr(road)}
                style={{ strokeWidth: size(2.4) }}
              />
              {slow.map((section, i) => (
                <polyline
                  key={i}
                  className={section.severity === "heavy" ? "nh-heavy" : "nh-slow"}
                  points={pointsAttr(section.points)}
                  style={{ strokeWidth: size(3.6) }}
                />
              ))}
            </g>
          )}

          <path className="nh-rail-glow" d={SKYLINE_PATH} style={{ strokeWidth: size(8) }} />
          <path
            ref={railRef}
            className="nh-rail"
            d={SKYLINE_PATH}
            style={{ strokeWidth: size(2.8) }}
          />
          {SKYLINE_STATIONS.map((s) => (
            <circle
              key={s.id}
              className="nh-station"
              cx={s.x}
              cy={s.y}
              r={size(2.6)}
              style={{ strokeWidth: size(1.4) }}
            />
          ))}

          {railReady &&
            trains.map((train) => {
              const place = trainPlace(railRef.current, train);
              if (!place) return null;
              return (
                <rect
                  key={train.key}
                  className="nh-train nh-moving"
                  x={-5}
                  y={-2.4}
                  width={10}
                  height={4.8}
                  rx={2.4}
                  style={{
                    transform: `translate(${place.x}px, ${place.y}px) rotate(${place.angle}deg)`,
                  }}
                />
              );
            })}
        </svg>
      </div>

      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-2 w-4 rounded-full bg-[var(--nh-rail)]"
          />
          {trainsReady
            ? `Skyline trains, as scheduled${trains.length ? "" : " (none on the line now)"}`
            : "Skyline line"}
        </span>
        {traffic && (
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="inline-block h-1 w-4 rounded-full bg-white/30" />
            {onH1 ? "Drive via H-1" : "Kapolei ↔ town drive"}, live traffic{" "}
            {minutesAgo(traffic.fetchedAt)}
          </span>
        )}
        {traffic && slow.length > 0 && (
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-1 w-4 rounded-full bg-[var(--nh-slow)]"
            />
            Slow stretches
          </span>
        )}
      </p>

      <p className="mt-1 text-xs text-muted-foreground/80">
        Map: US Census Bureau, © OpenStreetMap contributors. Timetable: TheBus. Traffic: TomTom.
      </p>

      <LiveNow />
    </div>
  );
}

const ICONS: Record<StripItem["id"], typeof Car> = {
  traffic: Car,
  skyline: TrainFront,
  showers: CloudRain,
};

/**
 * What is live right now, listed under the map: each real check (or Nalu's one line when there
 * are none). Unchecked
 * items are left out, and with nothing to say it renders nothing (no empty box).
 */
function LiveNow() {
  const { data } = useHomeLive();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const seconds = data ? honoluluNowSeconds(data, now) : 0;
  const items = useMemo(() => (data ? stripItems(data, seconds) : []), [data, seconds]);
  // Nalu's one line restates the checks below it, so it only shows when there are no checks.
  const line = data && items.length === 0 ? homeLineFor(data, seconds) : null;
  if (!line && items.length === 0) return null;
  return (
    <ul className="mt-4 grid gap-2" aria-live="polite">
      {line && (
        <li className="nh-card border-[var(--color-recommended)]/25 px-4 py-3 text-[0.95rem] font-semibold leading-6">
          {line}
        </li>
      )}
      {items.map((item) => {
        const Icon = ICONS[item.id];
        return (
          <li key={item.id} className="nh-card px-4 py-3">
            <span className="flex items-center gap-1.5 text-sm font-bold">
              <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              {item.label}
            </span>
            <span className="mt-0.5 block text-[0.95rem] leading-6 text-foreground/90">
              {item.text}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Where a train sits on the drawn line, nudged to its side of the guideway, and which way it faces. */
function trainPlace(path: SVGPathElement | null, train: TrainPosition) {
  if (!path) return null;
  const scale = path.getTotalLength() / SKYLINE_LENGTH;
  const at = Math.min(SKYLINE_LENGTH, Math.max(0, train.along)) * scale;
  const a = path.getPointAtLength(Math.max(0, at - 1));
  const b = path.getPointAtLength(Math.min(path.getTotalLength(), at + 1));
  const p = path.getPointAtLength(at);
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const side = train.direction === "eastbound" ? 2.6 : -2.6;
  return {
    x: p.x - Math.sin(angle) * side,
    y: p.y + Math.cos(angle) * side,
    angle: (angle * 180) / Math.PI,
  };
}
