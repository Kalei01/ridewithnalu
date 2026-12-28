import { useEffect, useRef } from "react";
import L from "leaflet";
import { isMapAlive, removeMapSafely } from "@/lib/leaflet-safe";

const TILES =
  "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=cb1_3t31_1_b6f69033d24b3d666819845e";
const CREDIT =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

/** One report on a map: a dot when the spot is known, a circle when it is only roughly known. */
export default function TrafficSpotMap({
  lat,
  lon,
  radiusM,
  exact,
  label,
}: {
  lat: number;
  lon: number;
  radiusM: number;
  exact: boolean;
  label: string;
}) {
  const nodeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = nodeRef.current;
    if (!node) return;
    const map = L.map(node, { scrollWheelZoom: false });
    L.tileLayer(TILES, { maxZoom: 20, subdomains: "abcd", attribution: CREDIT }).addTo(map);
    const at: L.LatLngTuple = [lat, lon];
    map.setView(at, exact ? 15 : radiusM > 2000 ? 12 : 14, { animate: false });
    if (!exact)
      L.circle(at, { radius: radiusM, color: "#f87171", weight: 2, fillOpacity: 0.15 }).addTo(map);
    else
      L.circleMarker(at, {
        radius: 10,
        color: "#ffffff",
        weight: 3,
        fillColor: "#ef4444",
        fillOpacity: 1,
      }).addTo(map);
    const frame = window.requestAnimationFrame(() => {
      if (isMapAlive(map)) map.invalidateSize({ animate: false });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      removeMapSafely(map);
    };
  }, [lat, lon, radiusM, exact]);

  return (
    <div
      ref={nodeRef}
      className="h-56 w-full overflow-hidden rounded-xl"
      aria-label={`Map: ${label}`}
    />
  );
}
