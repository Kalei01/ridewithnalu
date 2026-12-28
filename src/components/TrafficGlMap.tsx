import { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import type { TrafficReport } from "@/lib/traffic-view";

type Point = { lat: number; lon: number };
const HONOLULU: Point = { lat: 21.34, lon: -157.92 };

/**
 * Live map with slow roads coloured by the map's own traffic layer (yellow,
 * orange, red), plus the police reports we can place. The colours are live
 * speeds, not the reports: an accident that slows nobody colours nothing.
 */
export default function TrafficGlMap({
  me,
  reports,
}: {
  me: Point | null;
  /** Placed road reports, nearest first. */
  reports: TrafficReport[];
}) {
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [failed, setFailed] = useState(false);
  const token = import.meta.env["VITE_LOVABLE_CONNECTOR_MAPBOX_PUBLIC_TOKEN"] as string | undefined;

  useEffect(() => {
    if (!nodeRef.current || !token) return;
    mapboxgl.accessToken = token;
    const start = me ?? HONOLULU;
    const map = new mapboxgl.Map({
      container: nodeRef.current,
      style: "mapbox://styles/mapbox/navigation-night-v1",
      center: [start.lon, start.lat],
      zoom: me ? 11 : 9.6,
      cooperativeGestures: true,
    });
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "bottom-right");
    map.on("error", () => {
      if (!map.isStyleLoaded()) setFailed(true);
    });
    // Thick lines on slow roads only, so they read at a glance. The style's own thin traffic
    // lines are hidden so nothing is drawn twice.
    map.on("load", () => {
      for (const layer of map.getStyle()?.layers ?? []) {
        if (/traffic|congestion/i.test(layer.id))
          map.setLayoutProperty(layer.id, "visibility", "none");
      }
      map.addSource("nalu-traffic", { type: "vector", url: "mapbox://mapbox.mapbox-traffic-v1" });
      map.addLayer({
        id: "nalu-slow-roads",
        type: "line",
        source: "nalu-traffic",
        "source-layer": "traffic",
        filter: ["in", ["get", "congestion"], ["literal", ["moderate", "heavy", "severe"]]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": [
            "match",
            ["get", "congestion"],
            "moderate",
            "#facc15",
            "heavy",
            "#f97316",
            "#ef4444",
          ],
          "line-width": ["interpolate", ["linear"], ["zoom"], 9, 4, 13, 8, 16, 14],
        },
      });
    });
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // The map is built once; markers and the view follow below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const signature = `${me ? `${me.lat.toFixed(3)},${me.lon.toFixed(3)}` : "-"}#${reports.map((r) => r.id).join("|")}`;

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers: mapboxgl.Marker[] = [];
    const add = (p: Point, className: string, label: string) => {
      const el = document.createElement("div");
      el.className = className;
      el.setAttribute("aria-label", label);
      el.title = label;
      markers.push(new mapboxgl.Marker({ element: el }).setLngLat([p.lon, p.lat]).addTo(map));
    };
    for (const r of reports) {
      const colour =
        r.kind === "collision" || r.kind === "closure" ? "bg-red-500" : "bg-yellow-400";
      add(r.spot!, `size-4 rounded-full border-2 border-white ${colour}`, `${r.label}, ${r.place}`);
    }
    if (me) add(me, "size-4 rounded-full border-[3px] border-white bg-sky-400", "Your location");
    const shown: Point[] = [...(me ? [me] : []), ...reports.slice(0, 3).map((r) => r.spot!)];
    if (shown.length > 1) {
      const bounds = new mapboxgl.LngLatBounds();
      for (const p of shown) bounds.extend([p.lon, p.lat]);
      map.fitBounds(bounds, { padding: 48, maxZoom: 13, duration: 0 });
    }
    return () => markers.forEach((m) => m.remove());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  if (!token || failed)
    return <p className="p-4 text-base">The traffic map can’t load right now.</p>;
  return <div ref={nodeRef} className="h-full w-full" aria-label="Live traffic map" />;
}
