import L from "leaflet";
import "mapbox-gl/dist/mapbox-gl.css";
import { roadStretch, type LngLat, type Road } from "@/lib/road-highlight";

/**
 * Drawn over a Leaflet map's tiles: slowing and slow roads, and the stretch of
 * road each police report is about. Free-flowing roads are left alone.
 */
export type RoadAlert = {
  lat: number;
  lon: number;
  serious: boolean;
  freeway: boolean;
  /** How far the real spot could be. Only well-placed reports get a road line. */
  radiusM: number;
};
const LINE_WITHIN_M = 300;
const MOST_LINES = 8;
const EMPTY = { type: "FeatureCollection" as const, features: [] };
const STYLE = {
  version: 8 as const,
  projection: { name: "mercator" as const },
  sources: {
    traffic: { type: "vector" as const, url: "mapbox://mapbox.mapbox-traffic-v1" },
    alerts: { type: "geojson" as const, data: EMPTY },
  },
  layers: [
    {
      id: "nalu-slow-roads",
      type: "line" as const,
      source: "traffic",
      "source-layer": "traffic",
      filter: ["in", ["get", "congestion"], ["literal", ["moderate", "heavy", "severe"]]],
      layout: { "line-cap": "round" as const, "line-join": "round" as const },
      paint: {
        "line-color": ["match", ["get", "congestion"], "moderate", "#facc15", "#ef4444"],
        "line-width": ["interpolate", ["linear"], ["zoom"], 8, 2, 11, 3.5, 13, 5, 16, 10],
      },
    },
    {
      id: "nalu-alert-edge",
      type: "line" as const,
      source: "alerts",
      layout: { "line-cap": "round" as const, "line-join": "round" as const },
      paint: {
        "line-color": "#ffffff",
        "line-width": ["interpolate", ["linear"], ["zoom"], 8, 9, 11, 11, 13, 14, 16, 22],
      },
    },
    {
      id: "nalu-alert-roads",
      type: "line" as const,
      source: "alerts",
      layout: { "line-cap": "round" as const, "line-join": "round" as const },
      paint: {
        "line-color": ["case", ["get", "serious"], "#ef4444", "#facc15"],
        "line-width": ["interpolate", ["linear"], ["zoom"], 8, 6, 11, 8, 13, 10, 16, 16],
      },
    },
  ],
};

/**
 * Adds the live traffic lines to `map`; returns a function that removes them.
 * The drawing library is heavy, so it loads only after the map is up. If it
 * can't load, the map simply has no lines.
 */
export function addTrafficOverlay(
  map: L.Map,
  onUnavailable: () => void = () => undefined,
): {
  remove: () => void;
  setAlerts: (alerts: RoadAlert[]) => void;
} {
  let current: RoadAlert[] = [];
  let redraw = () => undefined as void;
  const setAlerts = (alerts: RoadAlert[]) => {
    current = alerts;
    redraw();
  };
  const token = import.meta.env["VITE_LOVABLE_CONNECTOR_MAPBOX_PUBLIC_TOKEN"] as string | undefined;
  if (!token) {
    onUnavailable();
    return { remove: () => undefined, setAlerts };
  }
  let removed = false;
  let undo = () => undefined as void;
  void import("mapbox-gl")
    .then(({ default: mapboxgl }) => {
      if (removed) return;
      const pane = map.getPane("nalu-traffic") ?? map.createPane("nalu-traffic");
      pane.style.zIndex = "250"; // above the map tiles, below every marker
      pane.style.pointerEvents = "none";
      const box = L.DomUtil.create("div", "", pane);
      const size = () => {
        const { x, y } = map.getSize();
        box.style.width = `${x}px`;
        box.style.height = `${y}px`;
      };
      size();
      mapboxgl.accessToken = token;
      const gl = new mapboxgl.Map({
        container: box,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        style: STYLE as any,
        interactive: false,
        attributionControl: false,
        center: [map.getCenter().lng, map.getCenter().lat],
        zoom: map.getZoom() - 1, // Mapbox tiles are twice the size of Leaflet's
      });
      const follow = () => {
        L.DomUtil.setPosition(box, map.containerPointToLayerPoint([0, 0]));
        const c = map.getCenter();
        gl.jumpTo({ center: [c.lng, c.lat], zoom: map.getZoom() - 1 });
      };
      const resize = () => {
        size();
        gl.resize();
        follow();
      };
      // Lines can't ride Leaflet's zoom animation, so they step out for it.
      const hide = () => (box.style.visibility = "hidden");
      const show = () => {
        follow();
        box.style.visibility = "visible";
      };
      // The road under each report comes from the road lines already loaded for this view.
      let drawn = "";
      redraw = () => {
        if (!gl.getSource("traffic")) return;
        const roads: Road[] = [];
        for (const f of gl.querySourceFeatures("traffic", { sourceLayer: "traffic" })) {
          const freeway = /^(motorway|trunk)/.test(String(f.properties?.["class"] ?? ""));
          const g = f.geometry;
          const lines =
            g.type === "LineString"
              ? [g.coordinates]
              : g.type === "MultiLineString"
                ? g.coordinates
                : [];
          for (const line of lines) roads.push({ line: line as LngLat[], freeway });
        }
        // Side streets aren't in the data when zoomed far out; don't paint a neighbour instead.
        const streets = gl.getZoom() >= 11;
        // At least a thumbnail of road on screen, but never a long guess.
        const metresPerPixel = 78271 / 2 ** gl.getZoom();
        const reach = Math.min(900, Math.max(350, 25 * metresPerPixel));
        const features = current
          .filter((a) => a.radiusM <= LINE_WITHIN_M && (a.freeway || streets))
          .slice(0, MOST_LINES)
          .flatMap((alert) =>
            roadStretch(roads, alert, reach).map((coordinates) => ({
              type: "Feature" as const,
              properties: { serious: alert.serious },
              geometry: { type: "LineString" as const, coordinates },
            })),
          );
        const next = JSON.stringify(features);
        if (next === drawn) return; // setting the same lines again would loop on "idle"
        drawn = next;
        const source = gl.getSource("alerts") as import("mapbox-gl").GeoJSONSource | undefined;
        source?.setData({ type: "FeatureCollection", features });
      };
      gl.on("idle", redraw);
      gl.on("error", () => {
        if (!gl.isStyleLoaded()) onUnavailable();
      });
      map.attributionControl?.setPrefix(false); // room for both credits on a phone
      map.attributionControl?.addAttribution("Traffic © Mapbox");
      map.on("move", follow);
      map.on("resize", resize);
      map.on("zoomstart", hide);
      map.on("zoomend", show);
      follow();
      undo = () => {
        map.off("move", follow);
        map.off("resize", resize);
        map.off("zoomstart", hide);
        map.off("zoomend", show);
        map.attributionControl?.removeAttribution("Traffic © Mapbox");
        gl.remove();
        box.remove();
      };
    })
    .catch(onUnavailable);
  return {
    remove: () => {
      removed = true;
      redraw = () => undefined;
      undo();
    },
    setAlerts,
  };
}
