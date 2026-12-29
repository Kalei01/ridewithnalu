import { useEffect, useMemo, useRef, useState } from "react";
import { SettingsHint } from "@/components/SettingsHint";
import { honoluluParts } from "@/lib/commute-formatting";
import { activeRegion } from "@/lib/region";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpLeft,
  ArrowUpRight,
  Flag,
  LocateFixed,
  RotateCcw,
  RefreshCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  bearingBetween,
  matchRoutePoint,
  routeDeviation,
  trimRoutePath,
  type TurnGlyph,
} from "@/lib/navigation-voice";

type Pt = { lat: number; lon: number };

export type LiveNavMapProps = {
  lines: Array<{ id: string; mode: "walk" | "drive" | "bus" | "rail"; points: Pt[] }>;
  destination: Pt | null;
  livePoint: Pt | null;
  /** GPS speed; selects freeway vs local off-route thresholds. */
  speedMps?: number | null;
  bearing: number | null;
  /** Actual GPS course, separate from route-smoothed camera heading. */
  gpsHeading?: number | null;
  gpsStatus?: string | null;
  maneuver: {
    glyph: TurnGlyph;
    distanceText: string;
    road: string;
    /** Where the exit/street leads, on its own line so it is never cut off. */
    toward?: string | null;
  } | null;
  /** Reported accident/closure ahead: what and where, in plain words. */
  incidentNotice?: { text: string; label: string; compact?: boolean } | null;
  eta: { arrive: string; range: string | null; minutes: number; distance: string | null; live?: boolean } | null;
  muted: boolean;
  onToggleMute: () => void;
  /** Opens Settings → Voice, from a small hint under the mute button. */
  onChangeVoice?: () => void;
  rerouting?: boolean;
  onRouteStateChange?: (state: {
    offRoute: boolean;
    crossTrackM: number;
    headingDivergence: number | null;
  }) => void;
  /** TomTom traffic stretches on the active route, drawn over the line. */
  traffic?: Array<{ severity: "moderate" | "heavy"; points: Pt[] }>;
  /** Next maneuver point and distance, for the on-road turn arrow. */
  turn?: { lat: number; lon: number; distanceM: number } | null;
  /** Feed-derived corridor waypoints (e.g. Skyline stations the route passes). */
  landmarks?: Array<{ id: string; lat: number; lon: number; label: string }>;
  /** Lift Recenter above a bottom overlay (px). */
  recenterBottom?: number;
};

const GLYPHS: Record<TurnGlyph, typeof ArrowUp> = {
  left: ArrowLeft,
  right: ArrowRight,
  "slight-left": ArrowUpLeft,
  "slight-right": ArrowUpRight,
  straight: ArrowUp,
  uturn: RotateCcw,
  roundabout: RefreshCcw,
  arrive: Flag,
};

/** Push the puck into the lower third so the road ahead fills the screen. */
function navPadding(map: mapboxgl.Map) {
  const { clientHeight: h, clientWidth: w } = map.getContainer();
  if (w > h && h < 600)
    return {
      top: Math.round(h * 0.35),
      bottom: Math.round(h * 0.05),
      left: Math.round(w * 0.3),
      right: 0,
    };
  return { top: Math.round(h * 0.5), bottom: Math.round(h * 0.06), left: 0, right: 0 };
}

/** Honolulu daylight (HST, no DST): day roughly 6:15 AM – 6:30 PM. */
export function isHonoluluDaytime(now = new Date()) {
  const { hour, minute } = honoluluParts(now);
  const minutes = hour * 60 + minute;
  return minutes >= 6 * 60 + 15 && minutes < 18 * 60 + 30;
}

function useNavStyle() {
  const [day, setDay] = useState(() => isHonoluluDaytime());
  useEffect(() => {
    const tick = () => setDay(isHonoluluDaytime());
    tick();
    const t = window.setInterval(tick, 60_000);
    return () => window.clearInterval(t);
  }, []);
  return day
    ? "mapbox://styles/mapbox/navigation-day-v1"
    : "mapbox://styles/mapbox/navigation-night-v1";
}

export default function LiveNavMap(props: LiveNavMapProps) {
  const {
    lines,
    destination,
    livePoint,
    speedMps,
    bearing,
    gpsHeading,
    gpsStatus,
    maneuver,
    incidentNotice,
    eta,
    muted,
    onToggleMute,
    onChangeVoice,
    rerouting = false,
    onRouteStateChange,
    traffic = [],
    turn = null,
    landmarks = [],
  } = props;
  const turnMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const landmarkMarkersRef = useRef<mapboxgl.Marker[]>([]);
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markerRef = useRef<mapboxgl.Marker | null>(null);
  const routeIndexRef = useRef<number | null>(null);
  const routeIdentityRef = useRef("");
  const divergentFixesRef = useRef(0);
  const evaluatedFixRef = useRef("");
  const followRef = useRef(true);
  const [following, setFollowing] = useState(true);
  const [ready, setReady] = useState(false);
  const path = useMemo(() => lines.flatMap((line) => line.points), [lines]);
  const routeIdentity = lines
    .map(
      (line) =>
        `${line.id}:${line.points.length}:${line.points[0]?.lat}:${line.points.at(-1)?.lat}`,
    )
    .join("|");
  if (routeIdentityRef.current !== routeIdentity) {
    routeIdentityRef.current = routeIdentity;
    routeIndexRef.current = null;
    divergentFixesRef.current = 0;
    evaluatedFixRef.current = "";
  }
  const physicalHeading = (speedMps ?? 0) >= 1.5 ? (gpsHeading ?? null) : null;
  const match = useMemo(
    () => (livePoint ? matchRoutePoint(livePoint, path, routeIndexRef.current, physicalHeading ?? bearing) : null),
    [livePoint, path, bearing, physicalHeading],
  );
  if (match && match.distanceM <= 80) routeIndexRef.current = match.segmentIndex;
  const displayedPoint = match && match.distanceM <= 80 ? match.point : livePoint;
  const heading = bearing ?? match?.bearing ?? null;
  const renderedLines = useMemo(() => {
    if (!match) return lines;
    let offset = 0;
    const forward: typeof lines = [];
    for (const line of lines) {
      const lastSegment = offset + Math.max(0, line.points.length - 2);
      if (match.segmentIndex > lastSegment) {
        offset += line.points.length;
        continue;
      }
      if (match.segmentIndex >= offset) {
        const localMatch = { ...match, segmentIndex: match.segmentIndex - offset };
        forward.push({ ...line, points: trimRoutePath(line.points, localMatch) });
      } else {
        forward.push(line);
      }
      offset += line.points.length;
    }
    return forward.length ? forward : lines;
  }, [lines, match]);
  const token = import.meta.env["VITE_LOVABLE_CONNECTOR_MAPBOX_PUBLIC_TOKEN"] as string | undefined;
  const mapStyle = useNavStyle();

  useEffect(() => {
    if (!livePoint || !match || gpsStatus) return;
    const fixKey = `${livePoint.lat}:${livePoint.lon}:${physicalHeading ?? "none"}`;
    if (evaluatedFixRef.current === fixKey) return;
    evaluatedFixRef.current = fixKey;
    const deviation = routeDeviation(match, physicalHeading, divergentFixesRef.current, speedMps ?? null);
    divergentFixesRef.current = deviation.divergentFixes;
    onRouteStateChange?.({
      offRoute: deviation.offRoute,
      crossTrackM: deviation.crossTrackM,
      headingDivergence: deviation.headingDivergence,
    });
  }, [livePoint, match, physicalHeading, onRouteStateChange, speedMps, gpsStatus]);

  useEffect(() => {
    if (!nodeRef.current || mapRef.current || !token) return;
    mapboxgl.accessToken = token;
    const start = livePoint ?? lines[0]?.points[0] ?? destination ?? activeRegion().center;
    const map = new mapboxgl.Map({
      container: nodeRef.current,
      style: mapStyle,
      center: [start.lon, start.lat],
      zoom: 17,
      pitch: 40,
      bearing: heading ?? 0,
      attributionControl: true,
    });
    map.setPadding(navPadding(map));
    const stopFollow = (event: object) => {
      if (!("originalEvent" in event)) return;
      followRef.current = false;
      setFollowing(false);
    };
    map.on("dragstart", stopFollow);
    map.on("rotatestart", stopFollow);
    map.on("pitchstart", stopFollow);
    map.on("load", () => {
      for (const layer of map.getStyle().layers ?? []) {
        if (/traffic|congestion|incidents/i.test(layer.id))
          map.setLayoutProperty(layer.id, "visibility", "none");
      }
      setReady(true);
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, mapStyle]);

  const trafficKey = traffic
    .map((t) => `${t.severity}:${t.points.length}:${t.points[0]?.lat}`)
    .join("|");
  const lineKey = renderedLines
    .map((l) => `${l.id}:${l.points.length}:${l.points[0]?.lat}:${l.points[0]?.lon}`)
    .join("|");
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    // Mapbox layer colours are deliberately explicit so the navigation route stays stable
    // across map styles and does not depend on CSS/OKLCH support inside the canvas.
    const colors = { drive: "#0A84FF", rail: "#0A84FF", bus: "#0A84FF", walk: "#F9FAFB" };
    const data: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features: renderedLines
        .filter((l) => l.points.length > 1)
        .map((l) => ({
          type: "Feature",
          properties: { color: colors[l.mode], walk: l.mode === "walk" },
          geometry: { type: "LineString", coordinates: l.points.map((p) => [p.lon, p.lat]) },
        })),
    };
    // Traffic signal colours remain restrained and functional: amber for moderate,
    // red for heavy. They sit above the sapphire route only where TomTom reports a stretch.
    const trafficData: GeoJSON.FeatureCollection = {
      type: "FeatureCollection",
      features: traffic
        .filter((t) => t.points.length > 1)
        .map((t) => ({
          type: "Feature",
          properties: { color: t.severity === "heavy" ? "#FF453A" : "#FF9F0A" },
          geometry: { type: "LineString", coordinates: t.points.map((p) => [p.lon, p.lat]) },
        })),
    };
    // Keep the journey above every road, label and 3D layer: platinum-white casing,
    // subtle titanium shadow, then an icy sapphire core.
    const raiseRouteLayers = () => {
      for (const id of [
        "nalu-route-halo",
        "nalu-route-casing",
        "nalu-route-line",
        "nalu-traffic-line",
      ])
        if (map.getLayer(id)) map.moveLayer(id);
    };
    const source = map.getSource("nalu-route") as mapboxgl.GeoJSONSource | undefined;
    if (source) {
      source.setData(data);
      (map.getSource("nalu-traffic") as mapboxgl.GeoJSONSource | undefined)?.setData(trafficData);
      raiseRouteLayers();
      return;
    }
    map.addSource("nalu-route", { type: "geojson", data });
    map.addLayer({
      id: "nalu-route-halo",
      type: "line",
      source: "nalu-route",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#F9FAFB", "line-width": 20, "line-opacity": 0.96 },
    });
    map.addLayer({
      id: "nalu-route-casing",
      type: "line",
      source: "nalu-route",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": "#DDE3EA", "line-width": 15, "line-opacity": 0.98 },
    });
    map.addLayer({
      id: "nalu-route-line",
      type: "line",
      source: "nalu-route",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": ["get", "color"],
        "line-width": 10,
        "line-dasharray": ["case", ["get", "walk"], ["literal", [1, 1.5]], ["literal", [1, 0]]],
      },
    });
    map.addSource("nalu-traffic", { type: "geojson", data: trafficData });
    map.addLayer({
      id: "nalu-traffic-line",
      type: "line",
      source: "nalu-traffic",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": ["get", "color"], "line-width": 5 },
    });
    raiseRouteLayers();
    if (destination) {
      const el = document.createElement("span");
      el.className = "nalu-journey-marker nalu-journey-marker-end";
      el.innerHTML = '<span class="nalu-journey-marker-label">END</span>';
      new mapboxgl.Marker({ element: el }).setLngLat([destination.lon, destination.lat]).addTo(map);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineKey, ready, trafficKey]);

  const turnBearing = useMemo(() => {
    if (!turn || path.length < 2) return null;
    let bestI = 0;
    let bestD = Infinity;
    for (let i = 0; i < path.length; i += 1) {
      const p = path[i]!;
      const d = Math.hypot(p.lat - turn.lat, (p.lon - turn.lon) * 0.93);
      if (d < bestD) {
        bestD = d;
        bestI = i;
      }
    }
    const ahead = path[Math.min(path.length - 1, bestI + 3)]!;
    return bearingBetween(turn, ahead);
  }, [turn?.lat, turn?.lon, path]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const show = turn && turn.distanceM <= 200 && turn.distanceM > 12 && turnBearing !== null;
    if (!show) {
      turnMarkerRef.current?.remove();
      turnMarkerRef.current = null;
      return;
    }
    if (!turnMarkerRef.current) {
      const el = document.createElement("div");
      el.className = "nalu-turn-arrow";
      turnMarkerRef.current = new mapboxgl.Marker({
        element: el,
        rotationAlignment: "map",
        pitchAlignment: "map",
      });
    }
    turnMarkerRef.current.setLngLat([turn.lon, turn.lat]).setRotation(turnBearing).addTo(map);
  }, [turn, turnBearing, ready]);

  const landmarkKey = landmarks.map((l) => l.id).join("|");
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    for (const m of landmarkMarkersRef.current) m.remove();
    landmarkMarkersRef.current = landmarks.slice(0, 4).map((l) => {
      const el = document.createElement("span");
      el.className = "nalu-landmark-pin";
      el.textContent = l.label;
      return new mapboxgl.Marker({ element: el }).setLngLat([l.lon, l.lat]).addTo(map);
    });
  }, [landmarkKey, ready]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (!displayedPoint || gpsStatus) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      const el = document.createElement("div");
      el.className = "nalu-nav-puck";
      el.innerHTML = '<span class="nalu-nav-puck-arrow"></span>';
      markerRef.current = new mapboxgl.Marker({
        element: el,
        rotationAlignment: "map",
        pitchAlignment: "map",
      })
        .setLngLat([displayedPoint.lon, displayedPoint.lat])
        .addTo(map);
    } else {
      markerRef.current.setLngLat([displayedPoint.lon, displayedPoint.lat]);
    }
    if (heading !== null) markerRef.current.setRotation(heading);
    if (!followRef.current) return;
    map.stop();
    map.easeTo({
      center: [displayedPoint.lon, displayedPoint.lat],
      bearing: heading ?? map.getBearing(),
      padding: navPadding(map),
      pitch: 40,
      zoom: Math.max(map.getZoom(), 16.9),
      duration: 1000,
      easing: (t) => t,
      essential: true,
    });
  }, [displayedPoint, heading, ready, gpsStatus]);

  const recenter = () => {
    followRef.current = true;
    setFollowing(true);
    const map = mapRef.current;
    if (map && displayedPoint) map.stop();
    if (map && displayedPoint)
      map.easeTo({
        center: [displayedPoint.lon, displayedPoint.lat],
        bearing: heading ?? 0,
        padding: navPadding(map),
        pitch: 40,
        zoom: 17,
        duration: 650,
      });
  };

  if (!token) return null;
  const Glyph = maneuver ? GLYPHS[maneuver.glyph] : null;

  return (
    <div className="relative isolate h-full w-full">
      <div ref={nodeRef} className="h-full w-full" aria-label="Heading-up navigation map" />

      <div className="pointer-events-none absolute left-[max(0.5rem,env(safe-area-inset-left))] right-[max(0.5rem,env(safe-area-inset-right))] top-[max(0.5rem,calc(env(safe-area-inset-top)+0.25rem))] z-10 flex items-start justify-between gap-2 max-lg:landscape:bottom-2">
        <div className="flex min-w-0 max-w-[62%] flex-col gap-2 max-lg:landscape:max-w-[30%]">
          {gpsStatus ? (
            <div className="nav-hud pointer-events-auto min-w-0 rounded-xl px-4 py-3" role="status">
              <p className="text-sm font-bold text-foreground">{gpsStatus}</p>
              <p className="mt-1 text-xs text-muted-foreground">Route preview only</p>
            </div>
          ) : rerouting ? (
            <div
              className="nav-hud pointer-events-auto min-w-0 rounded-xl px-4 py-3"
              role="status"
              aria-live="assertive"
            >
              <p className="text-base font-black text-foreground">Rerouting…</p>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">
                Proceeding to route…
              </p>
            </div>
          ) : maneuver && Glyph ? (
            <div
              className="nav-hud pointer-events-auto flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 max-lg:landscape:flex-col max-lg:landscape:items-start"
              aria-live="polite"
            >
              <Glyph
                className="size-9 shrink-0 text-primary"
                strokeWidth={2.6}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-2xl font-black leading-none tabular-nums text-foreground">
                  {maneuver.distanceText}
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-foreground/85">
                  {maneuver.road}
                </p>
                {maneuver.toward && (
                  <p className="mt-0.5 line-clamp-2 text-xs font-semibold leading-snug text-foreground/70">
                    toward {maneuver.toward}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <span />
          )}
          {incidentNotice && !rerouting && !gpsStatus && (
            <div
              className="nav-hud nav-hud-incident pointer-events-auto min-w-0 rounded-xl border px-3 py-2"
              role="status"
              aria-live="polite"
              data-testid="nav-incident-notice"
            >
              <p className="text-xs font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                {incidentNotice.label}
              </p>
              <p
                className={`mt-0.5 text-sm font-semibold leading-snug text-foreground line-clamp-3`}
              >
                {incidentNotice.text}
              </p>
            </div>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2 max-lg:landscape:flex-row max-lg:landscape:items-start">
          {eta && (
            <div
              className="nav-hud pointer-events-auto rounded-xl px-3 py-2 text-right"
              aria-live="polite"
            >
              <p className="text-lg font-black leading-none tabular-nums text-foreground">
                {eta.arrive}
              </p>
              {eta.live === false && <p className="mt-1 text-xs font-semibold text-muted-foreground">Estimated · not live</p>}
              <p className="mt-1 text-xs font-bold tabular-nums text-muted-foreground">
                {eta.minutes} min{eta.distance ? ` · ${eta.distance}` : ""}
              </p>
              {eta.range && (
                <p className="text-xs font-semibold tabular-nums text-muted-foreground">
                  {eta.range}
                </p>
              )}
            </div>
          )}
          <Button
            type="button"
            size="icon"
            variant="secondary"
            onClick={onToggleMute}
            aria-pressed={muted}
            aria-label={muted ? "Unmute voice guidance" : "Mute voice guidance"}
            className="nav-hud pointer-events-auto size-11 rounded-full"
          >
            {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
          </Button>
          {onChangeVoice && (
            <SettingsHint
              id="nav-voice"
              label="Change voice"
              onOpen={onChangeVoice}
              className="pointer-events-auto"
            />
          )}
        </div>
      </div>

      {!following && livePoint && (
        <Button
          type="button"
          onClick={recenter}
          style={props.recenterBottom ? { bottom: props.recenterBottom } : undefined}
          className="liquid-titanium-pill absolute bottom-4 left-1/2 z-10 h-11 -translate-x-1/2 gap-2 rounded-full px-5 font-bold shadow-xl"
        >
          <LocateFixed className="size-4 text-primary" /> Recenter
        </Button>
      )}
    </div>
  );
}
