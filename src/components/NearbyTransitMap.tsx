import { flyMotion, prefersReducedMotion } from "@/lib/motion";
import { useEffect, useRef, useState } from "react";
import { removeMapSafely } from "@/lib/leaflet-safe";
import L from "leaflet";
import { FOCUS_EVENT } from "@/lib/map-focus";
import { addTrafficOverlay } from "@/components/traffic-overlay";
import { LocateFixed, Map as MapIcon, Maximize, Satellite, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export type NearbyMapStop = {
  stopId: string;
  stopName: string;
  lat: number;
  lon: number;
  kind: "rail" | "bus";
  arrivals: Array<{ label: string; time: string; minutesAway: number }>;
};

export type MapIncident = {
  id: string;
  lat: number;
  lon: number;
  radiusM: number;
  exact: boolean;
  /** Red for accidents and closures, yellow for the rest. */
  serious: boolean;
  label: string;
  /** On a freeway: its line is kept to the freeway, a street report kept off it. */
  freeway: boolean;
  /** Short words for the tag on the map: "Accident". */
  tag: string;
};

/** How many reports are tagged at once, so the map stays readable. */
const TAGS = 5;

type NearbyTransitMapProps = {
  /** False when we don't know where the rider is: no "you" dot, and the island as the view. */
  located?: boolean;
  /** Traffic reports, nearest first. While there are any, the map opens wide enough to show them. */
  incidents?: MapIncident[];
  userPoint: { lat: number; lon: number };
  stops: NearbyMapStop[];
  selectedStopId: string | null;
  onSelectStop: (stopId: string) => void;
  onSetStart: (stop: NearbyMapStop) => void;
  onSetDestination: (stop: NearbyMapStop) => void;
  actionBusy?: boolean;
  /** Pixels of the map's lower part covered by something laid over it (a bottom sheet). */
  coverBottom?: number;
};

type Basemap = "standard" | "satellite";

const BASEMAPS = {
  standard: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=cb1_3t31_1_b6f69033d24b3d666819845e",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution:
      "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
  },
} as const;

function markerIcon(kind: "rail" | "bus", selected: boolean) {
  const label = kind === "rail" ? "Rail station" : "Bus stop";
  // Keep the map footprint stable; selection is communicated with a ring, not a stretched marker.
  const size = kind === "bus" ? 20 : 24;
  const half = size / 2;
  const glyph =
    kind === "rail"
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm0 3v4h10V6H7Zm0 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm10 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM8 19h8v2H8v-2Z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-1l1.5 2h-3L14 18h-4l-1.5 2h-3L7 18H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Zm0 3v5h12V7H6Zm1 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm10 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"/></svg>';
  const hitSize = 40;
  const hitHalf = hitSize / 2;
  return L.divIcon({
    className: "nalu-marker-shell",
    html: `<span class="nalu-marker nalu-marker-${kind}${selected ? " is-selected" : ""}" aria-label="${label}">${glyph}</span>`,
    iconSize: [hitSize, hitSize],
    iconAnchor: [hitHalf, hitHalf],
  });
}

export default function NearbyTransitMap({
  incidents = [],
  located = true,
  userPoint,
  stops,
  selectedStopId,
  onSelectStop,
  onSetStart,
  onSetDestination,
  actionBusy = false,
  coverBottom = 0,
}: NearbyTransitMapProps) {
  const [basemap, setBasemap] = useState<Basemap>("standard");
  const [previewStopId, setPreviewStopId] = useState<string | null>(null);
  const previewStop = stops.find((stop) => stop.stopId === previewStopId) ?? null;
  const previewMissing = Boolean(previewStopId && !previewStop);
  const previewLat = previewStop?.lat;
  const previewLon = previewStop?.lon;
  const cardRef = useRef<HTMLDivElement | null>(null);
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [noTraffic, setNoTraffic] = useState(false);
  const trafficRef = useRef<ReturnType<typeof addTrafficOverlay> | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const fittedStopsRef = useRef<string | null>(null);

  useEffect(() => {
    if (previewMissing) setPreviewStopId(null);
  }, [previewMissing]);

  useEffect(() => {
    const node = nodeRef.current;
    if (!node || mapRef.current) return;

    const map = L.map(node, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false,
      dragging: true,
    }).setView([userPoint.lat, userPoint.lon], 13);

    tileLayerRef.current = L.tileLayer(BASEMAPS.standard.url, {
      maxZoom: 19,
      subdomains: "abcd",
      attribution: BASEMAPS.standard.attribution,
    }).addTo(map);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    map.createPane("nalu-stop-pane");
    const stopPane = map.getPane("nalu-stop-pane");
    if (stopPane) stopPane.style.zIndex = "650";
    map.createPane("nalu-location-pane");
    const locationPane = map.getPane("nalu-location-pane");
    if (locationPane) locationPane.style.zIndex = "700";
    markersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const traffic = addTrafficOverlay(map, () => setNoTraffic(true));
    trafficRef.current = traffic;

    return () => {
      traffic.remove();
      trafficRef.current = null;
      removeMapSafely(map);
      mapRef.current = null;
      tileLayerRef.current = null;
      markersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const previousLayer = tileLayerRef.current;
    if (previousLayer) map.removeLayer(previousLayer);
    const next = BASEMAPS[basemap];
    tileLayerRef.current = L.tileLayer(next.url, {
      maxZoom: 19,
      subdomains: "abcd",
      attribution: next.attribution,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [basemap]);

  // Stop markers rebuild only when the stops or the selection change.
  const stopsSignature = stops
    .map((stop) => `${stop.stopId}:${stop.lat.toFixed(5)},${stop.lon.toFixed(5)}`)
    .join("|");
  const userDotRef = useRef<L.CircleMarker | null>(null);
  const onSelectStopRef = useRef(onSelectStop);
  onSelectStopRef.current = onSelectStop;
  const openPreview = (stopId: string) => {
    setPreviewStopId(stopId);
    onSelectStopRef.current(stopId);
  };
  const openPreviewRef = useRef(openPreview);
  openPreviewRef.current = openPreview;
  const userRef = useRef(userPoint);
  userRef.current = userPoint;

  useEffect(() => {
    const map = mapRef.current;
    const markers = markersRef.current;
    if (!map || !markers) return;
    markers.clearLayers();
    userDotRef.current = null;

    if (located) {
      userDotRef.current = L.circleMarker([userRef.current.lat, userRef.current.lon], {
        pane: "nalu-location-pane",
        radius: 7,
        color: "var(--color-foreground)",
        weight: 3,
        fillColor: "var(--color-location)",
        fillOpacity: 1,
        className: "nalu-location-dot",
      })
        .bindTooltip("Your location", { direction: "top", offset: [0, -10] })
        .addTo(markers);
    }

    for (const stop of stops) {
      const marker = L.marker([stop.lat, stop.lon], {
        pane: "nalu-stop-pane",
        icon: markerIcon(stop.kind, stop.stopId === (previewStopId ?? selectedStopId)),
        title: stop.stopName,
        keyboard: true,
      });
      marker.on("click", () => openPreviewRef.current(stop.stopId));
      const tooltip = document.createElement("span");
      tooltip.textContent = stop.stopName;
      marker.bindTooltip(tooltip, { direction: "top", offset: [0, -18] });
      marker.addTo(markers);
    }
  }, [stopsSignature, selectedStopId, previewStopId, located]);

  // Move the selected pin into the open space above the bottom preview card.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || previewLat === undefined || previewLon === undefined) return;
    const zoom = Math.max(map.getZoom(), 14);
    const cardHeight = cardRef.current?.offsetHeight ?? 180;
    const offset = Math.min(map.getSize().y * 0.32, cardHeight / 2 + 24);
    const pin = L.latLng(previewLat, previewLon);
    const center = map.unproject(map.project(pin, zoom).add([0, offset]), zoom);
    map.flyTo(center, zoom, { ...flyMotion(0.4) });
  }, [previewStopId, previewLat, previewLon]);

  // A sheet rising over the map's lower part: shift the view up by half the
  // change so what was centered stays centered in the part still visible.
  const coverRef = useRef(coverBottom);
  useEffect(() => {
    const map = mapRef.current;
    const delta = coverBottom - coverRef.current;
    coverRef.current = coverBottom;
    if (!map || !delta) return;
    map.panBy([0, delta / 2], { animate: !prefersReducedMotion(), duration: 0.28 });
  }, [coverBottom]);

  const incidentSignature = incidents
    .map((i) => i.id)
    .sort()
    .join("|");
  const fitSignature = incidents
    .slice(0, 3)
    .map((i) => i.id)
    .sort()
    .join("|");
  const incidentsRef = useRef(incidents);
  incidentsRef.current = incidents;
  const incidentLayerRef = useRef<L.LayerGroup | null>(null);
  const incidentMarkersRef = useRef(new Map<string, L.CircleMarker>());

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    incidentLayerRef.current?.remove();
    const layer = L.layerGroup().addTo(map);
    incidentLayerRef.current = layer;
    const markers = incidentMarkersRef.current;
    markers.clear();
    trafficRef.current?.setAlerts(incidentsRef.current);
    // A tag naming each nearby report; the road under it is coloured by the overlay.
    incidentsRef.current.forEach((item, index) => {
      const at: L.LatLngTuple = [item.lat, item.lon];
      // Roughly placed: a soft circle over the area, and the tag says "near".
      const rough = item.radiusM > 300;
      if (rough)
        L.circle(at, {
          radius: item.radiusM,
          stroke: false,
          fillColor: item.serious ? "#ef4444" : "#facc15",
          fillOpacity: 0.25,
        }).addTo(layer);
      // Tap the spot for what, where and when.
      const detail = document.createElement("span");
      detail.textContent = item.label;
      const marker = L.circleMarker(at, { radius: 20, stroke: false, fillOpacity: 0 })
        .bindPopup(detail)
        .addTo(layer);
      markers.set(item.id, marker);
      if (index >= TAGS) return;
      const tag = document.createElement("span");
      tag.textContent = rough ? `${item.tag} nearby` : item.tag;
      L.tooltip({
        permanent: true,
        direction: "top",
        className: `nalu-road-tag ${item.serious ? "is-serious" : "is-minor"}`,
      })
        .setLatLng(at)
        .setContent(tag)
        .addTo(layer);
    });
    return () => {
      markers.clear();
      layer.remove();
    };
  }, [incidentSignature]);

  const locatedRef = useRef(located);
  locatedRef.current = located;
  /** The rider plus the three nearest reports; with no reports, the rider and nearby stops. */
  const viewPoints = (): L.LatLngExpression[] => [
    ...(locatedRef.current ? [[userRef.current.lat, userRef.current.lon] as L.LatLngTuple] : []),
    ...(incidentsRef.current.length
      ? incidentsRef.current.slice(0, 3).map((i) => [i.lat, i.lon] as L.LatLngTuple)
      : stops.map((stop) => [stop.lat, stop.lon] as L.LatLngTuple)),
  ];

  const touchedRef = useRef(false);
  useEffect(() => {
    const node = nodeRef.current;
    const touched = () => (touchedRef.current = true);
    node?.addEventListener("pointerdown", touched);
    return () => node?.removeEventListener("pointerdown", touched);
  }, []);

  // Fit the viewport once per set of stops and reports, never on each GPS tick.
  useEffect(() => {
    const map = mapRef.current;
    const signature = `${located}#${stopsSignature}#${fitSignature}`;
    if (!map || fittedStopsRef.current === signature) return;
    // Once the rider has moved the map themselves, a new report doesn't yank it back.
    if (fittedStopsRef.current !== null && touchedRef.current) return;
    fittedStopsRef.current = signature;
    const points = viewPoints();
    map.invalidateSize({ animate: false });
    if (points.length > 1)
      map.fitBounds(L.latLngBounds(points), {
        paddingTopLeft: [56, 130],
        paddingBottomRight: [56, 110 + coverRef.current],
        maxZoom: 13,
      });
    else map.setView([userRef.current.lat, userRef.current.lon], located ? 14 : 10);
  }, [stopsSignature, fitSignature, located]);

  // The live dot slides to the new position without moving the viewport.
  useEffect(() => {
    userDotRef.current?.setLatLng([userPoint.lat, userPoint.lon]);
  }, [userPoint.lat, userPoint.lon]);

  // A report tapped in the traffic banner: bring the map into view and go there.
  useEffect(() => {
    const focus = (event: Event) => {
      const map = mapRef.current;
      const id = (event as CustomEvent<{ id: string }>).detail?.id;
      const marker = id ? incidentMarkersRef.current.get(id) : undefined;
      if (!map || !marker || !map.hasLayer(marker)) return;
      touchedRef.current = true;
      map.getContainer().scrollIntoView({
        block: "center",
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
      // Even reports beyond the tag limit or without a traffic overlay must be visible on tap.
      marker.openPopup();
      map.flyTo(marker.getLatLng(), 15, { ...flyMotion(0.6) });
      // Acknowledge only an actual marker, so the row's list link remains a fallback.
      event.preventDefault();
    };
    window.addEventListener(FOCUS_EVENT, focus);
    return () => window.removeEventListener(FOCUS_EVENT, focus);
  }, []);

  const recenter = () =>
    mapRef.current?.flyTo([userPoint.lat, userPoint.lon], 15, { ...flyMotion(0.4) });

  const fitNearby = () => {
    const map = mapRef.current;
    if (!map) return;
    const points = viewPoints();
    if (points.length > 1)
      map.flyToBounds(L.latLngBounds(points), {
        paddingTopLeft: [56, 130],
        paddingBottomRight: [56, 110 + coverRef.current],
        maxZoom: 13,
        ...flyMotion(0.4),
      });
  };

  return (
    <div
      className="relative z-0 isolate h-full w-full"
      style={{ "--nb-cover": `${coverBottom}px` } as React.CSSProperties}
    >
      <div
        ref={nodeRef}
        className="h-full w-full"
        aria-label="Map of nearby rail stations and bus stops"
      />
      <div
        className="absolute right-3 top-3 z-[500] flex flex-col items-end gap-2"
        aria-label="Map controls"
      >
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            onClick={fitNearby}
            aria-label="Fit nearby stops"
            title="Fit nearby stops"
            className="size-11 border border-border bg-background/95 shadow-lg backdrop-blur-md"
          >
            <Maximize className="size-5" />
          </Button>
          {located && (
            <Button
              type="button"
              variant="secondary"
              size="icon"
              onClick={recenter}
              aria-label="Recenter on my location"
              title="Recenter on my location"
              className="size-11 border border-border bg-background/95 shadow-lg backdrop-blur-md"
            >
              <LocateFixed className="size-5" />
            </Button>
          )}
        </div>
      </div>
      <div className="absolute bottom-10 left-3 z-[500]">
        <div className="flex overflow-hidden rounded-md border border-border bg-background/95 shadow-lg backdrop-blur-md">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Show standard map"
            aria-pressed={basemap === "standard"}
            data-pressed={basemap === "standard"}
            onClick={() => setBasemap("standard")}
            className="rounded-none px-2.5 text-[var(--nalu-platinum)] data-[pressed=true]:bg-primary data-[pressed=true]:text-[#04111f]"
          >
            <MapIcon /> Standard
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Show satellite map"
            aria-pressed={basemap === "satellite"}
            data-pressed={basemap === "satellite"}
            onClick={() => setBasemap("satellite")}
            className="rounded-none border-l border-border px-2.5 text-[var(--nalu-platinum)] data-[pressed=true]:bg-primary data-[pressed=true]:text-[#04111f]"
          >
            <Satellite /> Satellite
          </Button>
        </div>
      </div>
      <p className="pointer-events-none absolute left-3 top-16 z-[500] flex gap-2 rounded-full border border-border bg-background/90 px-3 py-1 text-xs font-semibold text-foreground">
        {noTraffic ? (
          <span>Live traffic unavailable</span>
        ) : (
          <>
            <span className="text-yellow-300">Slowing</span>
            <span className="text-red-400">Slow</span>
          </>
        )}
        {noTraffic ? null : <span className="text-muted-foreground">No color = moving</span>}
      </p>
      {previewStop && (
        <div
          ref={cardRef}
          role="region"
          aria-label={`Departures at ${previewStop.stopName}`}
          className="absolute inset-x-3 bottom-3 z-[1100] rounded-3xl bg-card/80 p-4 pt-2 shadow-2xl ring-1 ring-foreground/10 backdrop-blur-2xl backdrop-saturate-150"
        >
          <div aria-hidden className="mx-auto mb-2 h-1 w-9 rounded-full bg-foreground/20" />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-foreground">{previewStop.stopName}</p>
              <p className="text-xs text-muted-foreground">
                {previewStop.kind === "rail" ? "Skyline station" : "TheBus stop"} · scheduled
                departures
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 shrink-0"
              aria-label="Close stop preview"
              onClick={() => setPreviewStopId(null)}
            >
              <X className="size-4" />
            </Button>
          </div>
          <div className="mt-2 flex gap-2 overflow-x-auto" aria-live="polite">
            {previewStop.arrivals.length ? (
              previewStop.arrivals.slice(0, 3).map((arrival, index) => (
                <div
                  key={`${arrival.time}-${index}`}
                  className="min-w-20 rounded-lg bg-surface-raised px-2 py-1.5"
                >
                  <p className="truncate text-xs font-semibold text-foreground">{arrival.label}</p>
                  <p className="text-sm font-bold tabular-nums text-primary">
                    {arrival.minutesAway} min
                  </p>
                  <p className="text-xs tabular-nums text-muted-foreground">{arrival.time}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground">No upcoming scheduled departures.</p>
            )}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={actionBusy}
              onClick={() => onSetStart(previewStop)}
            >
              Set as Start
            </Button>
            <Button size="sm" disabled={actionBusy} onClick={() => onSetDestination(previewStop)}>
              Set as Destination
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
