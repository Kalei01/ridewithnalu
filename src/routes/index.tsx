import { VerdictSection } from "@/components/commute/sections/VerdictSection";
import { VerdictFollowUpSection } from "@/components/commute/sections/VerdictFollowUpSection";
import { TripCommitmentSection } from "@/components/commute/sections/TripCommitmentSection";
import { MapSection, type TransitMapSegment } from "@/components/commute/sections/MapSection";
import { ModeDetailsSection } from "@/components/commute/sections/ModeDetailsSection";
import { ArriveBySection } from "@/components/commute/sections/ArriveBySection";
import { BrowseScreen } from "@/components/commute/BrowseScreen";
import { BrowseSheetScreen } from "@/components/commute/browse/BrowseSheetScreen";
import { useBrowseSheetOptIn } from "@/components/commute/browse/browse-flag";
import { activeRegion, regionTimeZone } from "@/lib/region";
import { useGate } from "@/hooks/use-gate";
import { SettingsHint } from "@/components/SettingsHint";
import { RideCard } from "@/components/commute/RideCard";
import { WalkCard } from "@/components/commute/WalkCard";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { debugLog, endDebugSession, flushDebugLogs, startDebugSession } from "@/lib/debug-log";
import { RefreshCw, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PullToRefresh } from "@/components/commute/PullToRefresh";
import { useCelebrations } from "@/hooks/use-celebrations";
import { supabase } from "@/integrations/supabase/client";
import { reverseGeocode } from "@/lib/geocode.functions";
import { CommuteHeader } from "@/components/commute/CommuteHeader";
import { type TripChoice, type TripChoiceKey } from "@/components/commute/TripChoiceCards";
import {
  allowTimeNote,
  parkingNote,
  rowCheckFailed,
  skylineEmptyText,
  busEmptyText,
  transitChoices,
  tripSteps,
  usesSkyline,
} from "@/lib/trip-choices";
import { TripAccessQuestion } from "@/components/commute/TripAccessQuestion";
import { useFunnelTrip } from "@/hooks/use-funnel-trip";
import { landingView, mayAutoOpenUsualTrip } from "@/lib/landing-view";
import {
  accessResources,
  carTripAvailable,
  tripAccessExpired,
  vehicleToStation,
  type TripAccess,
} from "@/lib/trip-access";
import { DataExpiryNotice, useDataExpiry } from "@/components/commute/DataExpiry";
import { ApproachBanner } from "@/components/commute/LiveTripControls";
import { driveTime, type DriveTime } from "@/lib/drive.functions";
import { formatDriveMinutes } from "@/lib/drive/traffic-summary";
import { busArrivals } from "@/lib/bus-arrivals.functions";
import { outdoorConditions } from "@/lib/weather.functions";
import { incidentImpactText, incidentHeadline, incidentDetailText } from "@/lib/traffic-incidents";
import {
  detectTrafficAlert,
  postCommuteNotification,
  requestCommuteNotificationPermission,
  speakCommuteAlert,
  clearCommuteSpeech,
  keepNavigationAudioAlive,
  type TrafficAlertSnapshot,
  warmVoicesOnFirstTap,
} from "@/lib/commute-alerts";
import {
  ALERT_PREFS_KEY,
  defaultAlertPrefs,
  evaluateApproach,
  parseAlertPrefs,
  playChime,
  primeChimeAudio,
  type AlertPrefs,
  type ApproachState,
} from "@/lib/approach";
import { isPermissionDeniedError } from "@/lib/location-permission";
import {
  clockInputValue,
  findByKind,
  hasValidCoordinates,
  mergeSavedPlaces,
  migrateSavedPlaces,
  parseSavedPlaces,
  parseClockInput,
  LEGACY_SAVED_PLACES_KEY,
  SAVED_PLACES_KEY,
  type SavedPlace,
} from "@/lib/saved-places";
import { latestRailArrival as latestTransitArrival } from "@/lib/leave-by";
import { skylineFallbackHeadwayMinutes } from "@/lib/rail/skyline-fallback";
import {
  honoluluSecondsToIso,
  planDriveArrivalWithRange,
  solveFutureDrive,
} from "@/lib/drive/planner";
import { resolveTripDirection } from "@/lib/trip-direction";
import { createClientRateWindow } from "@/lib/client-rate-limit";
import {
  decideArrival,
  verdictMarginMinutes,
  type DecisionState,
} from "@/lib/decision/commute-decision";
import { createNaluVerdict } from "@/lib/intelligence/verdict-engine";
import { createCanonicalTrip } from "@/lib/intelligence/trip-model";
import { driveEstimate, transitEstimate } from "@/lib/decision/trip-estimate";
import { parseLockedItinerary } from "@/lib/rail/locked-itinerary";
import { type PlanMode } from "@/components/commute/ArriveByControls";
import { AccountDialog, type PlacesSyncStatus } from "@/components/account/AccountDialog";
import { useAuth } from "@/hooks/use-auth";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { arrivalRange, destinationAccess } from "@/lib/destination-access";
import { CAR_UNAVAILABLE_TEXT } from "@/lib/intelligence/drive-transit-decision";
import {
  VoiceGuide,
  isUsableNavigationFix,
  metersBetween,
  nextManeuver,
  smoothBearing,
  routeBearingAt,
  matchRoutePoint,
  bearingForRouteRequest,
  shouldSuppressReroute,
  REROUTE_BEARING_FRESH_MS,
  type RouteMatch,
} from "@/lib/navigation-voice";
import {
  CommitmentMemory,
  ExitDeclineWatcher,
  ROUTE_NOTICE_MS,
  resolveLiveRoute,
  throttledPlanMinute,
} from "@/lib/route-commitment";
import { detailedAlertCovers, newIncidentAlertMemory, planIncidentAlerts } from "@/lib/incident-alerts";
import { track } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { Waves } from "@/components/home/Waves";
import "@/components/home/home.css";
import {
  autoOpenAllowed,
  noteIgnored,
  noteUsed,
  predictSlot,
  readHabits,
  recordTripOpen,
} from "@/lib/trip-habits";
import { rescueAdvice } from "@/lib/nalu-ai.functions";
import { finishTripLog, startTripLog } from "@/lib/trip-log";
import { TellNaluLink } from "@/components/TellNalu";
import {
  parseSharedDestination,
  parseSharedStart,
  parseSharedTiming,
  sharedTripPreview,
  type SharedDestination,
} from "@/lib/share-trip";
import { LinkTripStart } from "@/components/commute/LinkTripStart";
import { SampleAnswer } from "@/components/home/SampleAnswer";
import { readHandoff, samePickerPoint, showPickerPreview } from "@/lib/home/picker-handoff";
import { LIVE_SAMPLE_SHOW_MS, type LiveSample } from "@/lib/home/live-sample";
import { createTripStopFinder, type StopRpc } from "@/lib/trip-stops";
import { startEarlyTripPlan } from "@/lib/trip-plan-client";
import { refFromUrl } from "@/lib/ref-source";
import { CarDefaultNote } from "@/components/commute/CarDefaultNote";
import {
  LOCATION_GIVE_UP_MS,
  accessIsLinkDefault,
  isSamePlace,
  linkTripScreen,
  nextLinkStatus,
  showCarDefaultNote,
  type LinkTripStatus,
  type StartPick,
} from "@/lib/link-trip";
import { nearestRailStation } from "@/lib/rail/park-and-ride";
import { airLine, type WeatherLine } from "@/components/commute/H1ConditionsCard";
import {
  clockFromSeconds,
  distanceM,
  formatDistance,
  honoluluIsoDow,
  honoluluSeconds,
  stationLabel,
  titleCase,
  transitStopName,
  walkingEstimate,
} from "@/lib/commute-formatting";
import type { NearbyMapStop } from "@/components/NearbyTransitMap";
import { SITE_URL } from "@/lib/site";
import {
  ACTIVE_TRIP_KEY,
  ARRIVE_BY_KEY,
  BROWSE_LOCATION_DENIED_KEY,
  BROWSE_STATION_KEY,
  BrowseDeparture,
  BrowseStation,
  BusStopTarget,
  COMMIT_KEY,
  Commitment,
  Coords,
  DIRECTION_KEY,
  DOWNTOWN_POINT,
  DecisionSnapshot,
  DirectionOverride,
  KAPOLEI_POINT,
  LEGACY_STORAGE_PREFIX,
  LIVE_ROUTE_CACHE_KEY,
  LOCATION_DENIED_KEY,
  LOCKED_OPTION_KEY,
  Leg,
  NearbyArrival,
  NearbyStop,
  OVERRIDE_MS,
  Option,
  OutdoorMoment,
  PARKED_KEY,
  PLAN_MODE_KEY,
  RailLineStation,
  SETUP_DISMISSED_KEY,
  STORAGE_KEY,
  Setup,
  TOSS_UP_MIN,
  TransitLegSequence,
  UiDecisionState,
  changedMinutes,
  emptySetup,
  heatLine,
  optionIdentity,
  parseCommitment,
  rainLine,
  vehicleName,
} from "@/lib/commute-model";
import { SettingsPageId, SetupDialog } from "@/components/settings/SetupDialog";
import {
  RAIL_STATIONS_STALE_MS,
  fetchRailStations,
  useRailStations,
} from "@/hooks/use-rail-stations";
import { matchLiveArrival } from "@/components/commute/RailTripBreakdown";
import { QuickPlaceDialog, resolveShortcut, shortcutLabel } from "@/components/places/Shortcuts";
import { scrollBehavior } from "@/lib/motion";
import { liveTripSteps } from "@/lib/live-trip-steps";

import { plannerRpc } from "@/lib/transit-plan";
import { planTrip } from "@/lib/trip-plan-client";
import { dropDeparted } from "@/lib/rail/departed";
import { tripCheckingSteps, weatherSummaryText } from "@/lib/loading-labels";
import { honoluluDaysBetween, shiftOptionDays } from "@/lib/service-day";
import { withStation } from "@/lib/rail/station-names";

const HOME_TITLE = "Nalu: Drive, TheBus or Skyline? Oʻahu Commute App";
const HOME_DESCRIPTION =
  "Free Oʻahu commute app: Nalu checks live traffic, TheBus and Skyline for your trip and tells you whether to drive or ride, and when to leave.";

/** One shared empty list, so memos keyed on stations stay stable before they load. */
const NO_STATIONS: import("@/lib/commute-model").RailStation[] = [];

export const Route = createFileRoute("/")({
  // First-time visitors and search engines see the introduction here (see
  // AppRouteGate in __root.tsx); returning visitors get the app.
  head: ({ match }) => {
    // A link to a trip (a shared answer or a guide's button) previews as that
    // trip in Messages and social apps. The page, title and canonical stay the same.
    const trip = sharedTripPreview(match.search as Record<string, unknown> | undefined);
    const previewTitle = trip?.title ?? HOME_TITLE;
    const previewDescription = trip?.description ?? HOME_DESCRIPTION;
    return {
      meta: [
        { title: HOME_TITLE },
        { name: "description", content: HOME_DESCRIPTION },
        { property: "og:title", content: previewTitle },
        { property: "og:description", content: previewDescription },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "Nalu" },
        { property: "og:url", content: SITE_URL + "/" },
        { property: "og:locale", content: "en_US" },
        { property: "og:image", content: SITE_URL + "/social-card.png" },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: previewTitle },
        { name: "twitter:description", content: previewDescription },
        { name: "twitter:image", content: SITE_URL + "/social-card.png" },
      ],
      links: [{ rel: "canonical", href: SITE_URL + "/" }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebSite",
                "@id": SITE_URL + "/#website",
                name: "Nalu",
                url: SITE_URL + "/",
                description:
                  "An Oʻahu commute app that tells you whether to drive or take TheBus or Skyline, and when to leave.",
              },
              {
                "@type": "Organization",
                "@id": SITE_URL + "/#organization",
                name: "Nalu",
                url: SITE_URL + "/",
                logo: SITE_URL + "/icons/icon-512.png",
              },
              {
                "@type": "SoftwareApplication",
                "@id": SITE_URL + "/#app",
                name: "Nalu",
                url: SITE_URL + "/",
                image: SITE_URL + "/social-card.png",
                description: HOME_DESCRIPTION,
                applicationCategory: "TravelApplication",
                operatingSystem: "Web",
                areaServed: { "@type": "Place", name: "Oʻahu, Hawaiʻi" },
                isAccessibleForFree: true,
                offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
                publisher: { "@id": SITE_URL + "/#organization" },
                featureList: [
                  "Drive or transit decision for your trip",
                  "When to leave, and time-to-leave alerts",
                  "TheBus and Skyline trip planning with transfers",
                  "Arrive By planning",
                ],
              },
            ],
          }),
        },
      ],
    };
  },
  component: Index,
});

/** Same direction, endpoints and access: only then may the last result fill in while a refresh loads. */
function sameTrip(previous: readonly unknown[], current: readonly unknown[]) {
  const identity = (key: readonly unknown[]) =>
    JSON.stringify([
      key.slice(1, 6),
      key.find((part) => typeof part === "string" && part.startsWith("access:")),
    ]);
  return identity(previous) === identity(current);
}

function Index() {
  const { user, loading: authLoading, signedInAt } = useAuth();
  // Plan checks (all allowed while the plan switches are off, Phase 1).
  const gate = useGate();
  const browseSheetOn = useBrowseSheetOptIn();
  const [now, setNow] = useState(() => new Date());
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    updateOnline();
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);
  const [hydrated, setHydrated] = useState(false);
  // A trip opened from a link: its destination, and how far finding the start has got.
  const [linkTrip, setLinkTrip] = useState<SharedDestination | null>(null);
  const [linkStatus, setLinkStatus] = useState<LinkTripStatus>("pending");
  // Set once a start point is being used, so a late location reading can't replace a typed one.
  const linkStartTakenRef = useRef(false);
  const [pageView, setPageView] = useState<"browse" | "commute">("browse");
  const initialPageViewSetRef = useRef(false);
  const [setup, setSetup] = useState<Setup>(emptySetup);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [mapSetupDraft, setMapSetupDraft] = useState<Setup | null>(null);
  const [mapStopActionBusy, setMapStopActionBusy] = useState(false);
  const mapStopActionBusyRef = useRef(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsPage, setSettingsPage] = useState<SettingsPageId | null>(null);
  const openSettingsAt = (page: SettingsPageId) => {
    setSettingsPage(page);
    setSettingsOpen(true);
  };
  const openSettingsList = () => {
    setSettingsPage(null);
    setSettingsOpen(true);
  };
  useEffect(() => warmVoicesOnFirstTap(), []);
  const [accountOpen, setAccountOpen] = useState(false);
  const [restoreSlot, setRestoreSlot] = useState<string | null>(null);
  const [quickPlaceSlot, setQuickPlaceSlot] = useState<string | null>(null);
  const [placesSyncStatus, setPlacesSyncStatus] = useState<PlacesSyncStatus>("idle");
  const [syncRetry, setSyncRetry] = useState(0);
  const [syncReadyUser, setSyncReadyUser] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const queryClient = useQueryClient();
  // The trip's transit-stop lookups. A link's destination lookups start the moment the page
  // opens (while the phone finds where the rider is), and the same answer is reused by the trip.
  const stopFinder = useMemo(
    () =>
      createTripStopFinder(((name, args) =>
        (supabase as unknown as { rpc: StopRpc }).rpc(name, args)) as StopRpc),
    [],
  );
  // The commute picker's already-checked answer for this link's pair (see picker-handoff.ts).
  // Shown while the app's own full check runs; the app's verdict replaces it.
  // True for a link trip that asks "Leave now": its trip search may be sent before the phone has
  // found the stops (the server finds them). Set when the link is read; Arrive By never uses it.
  const earlyPlanOkRef = useRef(false);
  const [pickerPreview, setPickerPreview] = useState<{
    sample: LiveSample;
    from: { lat: number; lon: number };
    to: { lat: number; lon: number };
  } | null>(null);
  // Starting a trip or pulling to refresh must show truly live conditions, so
  // the next traffic lookup skips the short server-side cache once.
  const forcedTrafficRefresh = useRef(false);
  function takeForcedTrafficRefresh() {
    return forcedTrafficRefresh.current;
  }
  async function refreshTrafficNow() {
    forcedTrafficRefresh.current = true;
    await Promise.allSettled([
      queryClient.invalidateQueries({ queryKey: ["drive"] }),
      queryClient.invalidateQueries({ queryKey: ["browse-h1"] }),
    ]);
    forcedTrafficRefresh.current = false;
  }
  const [override, setOverride] = useState<DirectionOverride | null>(null);
  const [browseStation, setBrowseStation] = useState<BrowseStation | null>(null);
  const [selectedNearbyStopId, setSelectedNearbyStopId] = useState<string | null>(null);
  const [browseLocationDenied, setBrowseLocationDenied] = useState(false);
  const [locationDenied, setLocationDenied] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"transit" | "drive">("transit");
  // Once the commuter is underway the chosen mode is locked: the verdict must
  // never flip a driver onto rail, or a rider onto the freeway, mid-trip.
  const [commitment, setCommitment] = useState<Commitment | null>(null);
  // The itinerary boarded, held for the duration of a locked transit trip.
  const lockedOptionRef = useRef<Option | null>(null);
  const lockedItineraryCandidate = useRef<Option | null>(null);
  const decisionHistoryRef = useRef<{
    key: string;
    state: "drive" | "transit" | "same";
    snapshot: DecisionSnapshot | null;
  } | null>(null);
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);
  const [planMode, setPlanMode] = useState<PlanMode>("leave-now");
  const [arriveByInput, setArriveByInput] = useState("");
  const [alertPrefs, setAlertPrefs] = useState<AlertPrefs>(defaultAlertPrefs);
  const syncedUserRef = useRef<string | null>(null);
  const syncStateRef = useRef({
    savedPlaces,
    alertPrefs,
    planMode,
    arriveByInput,
    setup,
    configured: false,
  });

  useEffect(() => {
    const migrateStorage = (key: string, legacySuffix: string) => {
      const current = window.localStorage.getItem(key);
      if (current !== null) return current;
      const legacyKey = `${LEGACY_STORAGE_PREFIX}-${legacySuffix}`;
      const legacy = window.localStorage.getItem(legacyKey);
      if (legacy !== null) window.localStorage.setItem(key, legacy);
      window.localStorage.removeItem(legacyKey);
      return legacy;
    };
    const stored = migrateStorage(STORAGE_KEY, "setup-v3");
    if (stored) {
      try {
        const saved = { ...emptySetup, ...(JSON.parse(stored) as Partial<Setup>) };
        // Older saves only kept the address; use it as the display name.
        setSetup({ ...saved, destinationName: saved.destinationName || saved.destinationAddress });
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
    // First launch lands directly on the home screen; the user opens
    // WHERE TO? themselves when they are ready to set up a trip.
    migrateStorage(BROWSE_STATION_KEY, "browse-station-v1");
    migrateStorage(BROWSE_LOCATION_DENIED_KEY, "browse-location-denied-v1");
    migrateStorage(LOCATION_DENIED_KEY, "location-denied-v1");
    migrateStorage(DIRECTION_KEY, "direction-v1");
    // Nalu no longer remembers where a car is parked; clear what older versions saved.
    window.localStorage.removeItem(PARKED_KEY);
    window.localStorage.removeItem("parked-v1");
    // Trip tracking was removed; clear any trip state left on the phone.
    window.localStorage.removeItem(ACTIVE_TRIP_KEY);
    const migratedPlaces = migrateSavedPlaces(
      window.localStorage.getItem(SAVED_PLACES_KEY),
      window.localStorage.getItem(LEGACY_SAVED_PLACES_KEY),
      stored,
    );
    setSavedPlaces(migratedPlaces);
    if (migratedPlaces.length)
      window.localStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(migratedPlaces));
    const storedCommitment = parseCommitment(window.localStorage.getItem(COMMIT_KEY));
    if (storedCommitment) {
      setCommitment(storedCommitment);
      setSelectedMode(storedCommitment.mode);
      if (storedCommitment.access) {
        setAccessAnswer(storedCommitment.access);
        setAccessFromLink(storedCommitment.accessFromLink === true);
      }
      if (storedCommitment.mode === "transit")
        lockedOptionRef.current = parseLockedItinerary(
          window.localStorage.getItem(LOCKED_OPTION_KEY),
        );
    }
    const storedMode = window.localStorage.getItem(PLAN_MODE_KEY);
    if (storedMode === "arrive-by" || storedMode === "leave-now") setPlanMode(storedMode);
    setArriveByInput(window.localStorage.getItem(ARRIVE_BY_KEY) ?? "");
    // A trip link is read here, in the same pass that marks the screen ready, so the
    // first screen is the link's destination and never a flash of Browse.
    setLinkTrip(parseSharedDestination(window.location.search));
    setHydrated(true);
  }, []);
  // Browse/inspection mode does not need a 30s root render. Keep the clock
  // local to the page at a slower cadence; active navigation keeps its own
  // 10s liveTick below and remains intentionally responsive. This is separate
  // from loading saved data above: re-reading the saved trip on every change
  // re-created it, which re-ran the load many times a second during a trip.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), commitment ? 30_000 : 120_000);
    // A tab hidden for a while catches up the moment it is shown again.
    const onShow = () => {
      if (document.visibilityState === "visible") setNow(new Date());
    };
    document.addEventListener("visibilitychange", onShow);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [commitment]);

  // Local data remains authoritative on the device. On sign-in, merge any
  // cloud copy with the guest's current places before enabling ongoing sync.
  useEffect(() => {
    if (!hydrated || !user || syncedUserRef.current === user.id) return;
    let cancelled = false;
    setPlacesSyncStatus("loading");
    void (async () => {
      try {
        const { data, error } = await supabase
          .from("user_preferences")
          .select("saved_places,preferences,last_setup")
          .eq("user_id", user.id)
          .maybeSingle();
        if (cancelled) return;
        // A failed read is not an empty account. Never overwrite the backup after
        // a failed restore; let the rider retry while their local places remain usable.
        if (error) throw error;
        const remotePlaces = parseSavedPlaces(JSON.stringify(data?.saved_places ?? []));
        const latestState = syncStateRef.current;
        const nextPlaces = mergeSavedPlaces(remotePlaces, latestState.savedPlaces);
        if (nextPlaces.length) persistPlaces(nextPlaces);
        const preferences =
          data?.preferences &&
          typeof data.preferences === "object" &&
          !Array.isArray(data.preferences)
            ? (data.preferences as Record<string, unknown>)
            : {};
        if (!window.localStorage.getItem(ALERT_PREFS_KEY) && preferences["alertPrefs"]) {
          const restored = parseAlertPrefs(JSON.stringify(preferences["alertPrefs"]));
          saveAlertPrefs(restored);
        }
        const displayName =
          typeof user.user_metadata?.["full_name"] === "string"
            ? user.user_metadata["full_name"]
            : null;
        const avatarUrl =
          typeof user.user_metadata?.["avatar_url"] === "string"
            ? user.user_metadata["avatar_url"]
            : null;
        if (cancelled) return;
        const currentState = syncStateRef.current;
        const writes = await Promise.all([
          supabase.from("profiles").upsert({
            id: user.id,
            display_name: displayName,
            avatar_url: avatarUrl,
            updated_at: new Date().toISOString(),
          }),
          supabase.from("user_preferences").upsert({
            user_id: user.id,
            saved_places: nextPlaces,
            preferences: {
              alertPrefs: currentState.alertPrefs,
              planMode: currentState.planMode,
              arriveByInput: currentState.arriveByInput,
            },
            last_setup: currentState.configured ? currentState.setup : (data?.last_setup ?? null),
            updated_at: new Date().toISOString(),
          }),
        ]);
        if (cancelled) return;
        if (writes.some((result) => result.error))
          throw new Error("Could not save account preferences");
        syncedUserRef.current = user.id;
        setSyncReadyUser(user.id);
        setPlacesSyncStatus("synced");
      } catch {
        if (!cancelled) setPlacesSyncStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, user?.id, syncRetry]);

  useEffect(() => {
    if (!user) {
      syncedUserRef.current = null;
      setSyncReadyUser(null);
      setPlacesSyncStatus("idle");
    }
  }, [user]);

  useEffect(() => {
    if (!user || syncReadyUser !== user.id) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setPlacesSyncStatus("saving");
      void (async () => {
        try {
          const { error } = await supabase.from("user_preferences").upsert({
            user_id: user.id,
            saved_places: savedPlaces,
            preferences: { alertPrefs, planMode, arriveByInput },
            last_setup: syncStateRef.current.configured ? setup : null,
            updated_at: new Date().toISOString(),
          });
          if (!cancelled) setPlacesSyncStatus(error ? "error" : "synced");
        } catch {
          if (!cancelled) setPlacesSyncStatus("error");
        }
      })();
    }, 500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [user?.id, syncReadyUser, savedPlaces, alertPrefs, planMode, arriveByInput, setup]);

  // Track whether the browser has blocked location so the app can offer
  // recovery steps instead of silently falling back to a default station.
  useEffect(() => {
    let cancelled = false;
    if (window.localStorage.getItem(LOCATION_DENIED_KEY) === "1") setLocationDenied(true);
    let status: PermissionStatus | null = null;
    const sync = () => {
      if (cancelled || !status) return;
      if (status.state === "denied") {
        setLocationDenied(true);
        window.localStorage.setItem(LOCATION_DENIED_KEY, "1");
      } else if (status.state === "granted" || status.state === "prompt") {
        setLocationDenied(false);
        window.localStorage.removeItem(LOCATION_DENIED_KEY);
      }
    };
    navigator.permissions
      ?.query({ name: "geolocation" as PermissionName })
      .then((result) => {
        if (cancelled) return;
        status = result;
        status.onchange = sync;
        sync();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (status) status.onchange = null;
    };
  }, []);

  function recordLocationDenied() {
    setLocationDenied(true);
    window.localStorage.setItem(LOCATION_DENIED_KEY, "1");
  }

  // A manual choice wins; otherwise infer the planner direction from the
  // selected destination without reversing the user's actual trip endpoints.
  const overrideActive = Boolean(override && now.getTime() - override.at < OVERRIDE_MS);
  const savedHome = findByKind(savedPlaces, "home");
  const tripDirection = resolveTripDirection({
    origin: { lat: setup.homeLat, lon: setup.homeLon },
    destination: { lat: setup.destLat, lon: setup.destLon },
    savedHome,
    manualInbound: overrideActive ? Boolean(override?.inbound) : null,
  });
  const { inbound, reverseTrip, departingFromSavedHome, arrivingAtSavedHome } = tripDirection;
  const arrivingHome = reverseTrip || arrivingAtSavedHome;

  function chooseDirection(next: boolean) {
    const entry: DirectionOverride = { inbound: next, at: Date.now() };
    setOverride(entry);
    window.localStorage.setItem(DIRECTION_KEY, JSON.stringify(entry));
  }

  function persist(next: Setup) {
    setSetup(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function persistPlaces(next: SavedPlace[]) {
    setSavedPlaces(next);
    window.localStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(next));
  }

  function choosePlanMode(next: PlanMode) {
    if (next === "arrive-by" && !gate.require("arrive_by")) return;
    // Open with a real time (an hour out, to the next quarter hour) instead of "--:-- --".
    // Late at night the hour-out time would roll past midnight: leave the field empty then.
    const target = Math.ceil((honoluluSeconds(new Date()) + 3600) / 900) * 900;
    if (next === "arrive-by" && !arriveByInput && target < 86400) {
      const hh = String(Math.floor(target / 3600)).padStart(2, "0");
      const mm = String(Math.floor((target % 3600) / 60)).padStart(2, "0");
      chooseArriveBy(`${hh}:${mm}`);
    }
    setPlanMode(next);
    window.localStorage.setItem(PLAN_MODE_KEY, next);
  }

  function chooseArriveBy(next: string) {
    setArriveByInput(next);
    window.localStorage.setItem(ARRIVE_BY_KEY, next);
  }

  /** Commit to a mode for the trip underway and stop the verdict changing it. */
  function commitMode(next: "transit" | "drive") {
    requestCommuteNotificationPermission();
    const entry: Commitment = {
      mode: next,
      at: Date.now(),
      ...(tripAccess ? { access: tripAccess } : {}),
      ...(tripAccess === "vehicle" && accessFromLink ? { accessFromLink: true } : {}),
    };
    const driveEst = driveTripEstimate.expectedDurationMinutes;
    startTripLog({
      mode: next,
      startedAt: entry.at,
      chosenMinutes: next === "drive" ? driveEst : transitMinutes,
      otherMinutes: next === "drive" ? transitMinutes : driveEst,
    });
    track("active_trip_started", { mode: next });
    setCommitment(entry);
    setSelectedMode(next);
    // Freeze the itinerary in front of the rider, transfers included.
    lockedOptionRef.current = next === "transit" ? lockedItineraryCandidate.current : null;
    window.localStorage.setItem(COMMIT_KEY, JSON.stringify(entry));
    if (lockedOptionRef.current)
      window.localStorage.setItem(LOCKED_OPTION_KEY, JSON.stringify(lockedOptionRef.current));
    else window.localStorage.removeItem(LOCKED_OPTION_KEY);
  }

  /** Release the lock so Nalu can recommend again. */
  function releaseCommitment() {
    finishTripLog();
    setCommitment(null);
    lockedOptionRef.current = null;
    window.localStorage.removeItem(COMMIT_KEY);
    window.localStorage.removeItem(LOCKED_OPTION_KEY);
  }

  /** An active trip stays on its committed mode until it is ended. */
  function chooseMode(next: "transit" | "drive") {
    if (commitment) return;
    setSelectedMode(next);
  }

  // "End trip" clears the saved commute and its overrides, returning to browse
  // mode where departures stay visible and a new trip can be set up anytime.
  function endTrip() {
    setSetup(emptySetup);
    setPageView("browse");
    syncStateRef.current = {
      ...syncStateRef.current,
      setup: emptySetup,
      configured: false,
    };
    window.localStorage.removeItem(STORAGE_KEY);
    setOverride(null);
    window.localStorage.removeItem(DIRECTION_KEY);
    window.localStorage.removeItem(PARKED_KEY);
    setSettingsOpen(false);
    setOnboardingOpen(false);
    setSelectedMode("transit");
    setSelectedDeparture(null);
    setPlanMode("leave-now");
    setArriveByInput("");
    window.localStorage.removeItem(PLAN_MODE_KEY);
    window.localStorage.removeItem(ARRIVE_BY_KEY);
    window.localStorage.setItem(SETUP_DISMISSED_KEY, "1");
    // The next trip asks again whether it may include driving.
    forgetTripAccess();
    // Releasing the lock also stops the GPS watcher and the 2-minute traffic
    // polling, both of which are gated on an active committed drive.
    releaseCommitment();
  }

  const handledSignInRef = useRef<number | null>(null);
  useEffect(() => {
    if (!signedInAt || handledSignInRef.current === signedInAt) return;
    handledSignInRef.current = signedInAt;
    // Authentication may finish after local hydration or cloud sync. Clear only
    // transient trip state; saved places and account preferences remain intact.
    setSetup(emptySetup);
    setPageView("browse");
    syncStateRef.current = {
      ...syncStateRef.current,
      setup: emptySetup,
      configured: false,
    };
    window.localStorage.removeItem(STORAGE_KEY);
    setCommitment(null);
    lockedOptionRef.current = null;
    window.localStorage.removeItem(COMMIT_KEY);
    window.localStorage.removeItem(LOCKED_OPTION_KEY);
    setOverride(null);
    window.localStorage.removeItem(DIRECTION_KEY);
    setSelectedDeparture(null);
    setSelectedMode("transit");
    setOnboardingOpen(false);
    setSettingsOpen(false);
    forgetTripAccess();
  }, [signedInAt]);

  const timeParts = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        timeZone: regionTimeZone(),
        weekday: "long",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
        .formatToParts(now)
        .reduce(
          (acc, part) => {
            if (part.type === "weekday") acc.w = part.value;
            else if (part.type === "month") acc.m = part.value;
            else if (part.type === "day") acc.d = part.value;
            else if (part.type === "hour") acc.h = part.value;
            else if (part.type === "minute") acc.min = part.value;
            else if (part.type === "dayPeriod") acc.p = part.value;
            return acc;
          },
          { w: "", m: "", d: "", h: "", min: "", p: "" },
        ),
    [now],
  );
  const timeText = `${timeParts.w}, ${timeParts.m} ${timeParts.d} · ${timeParts.h}:${timeParts.min} ${timeParts.p}`;

  const configured =
    hasValidCoordinates({ lat: setup.homeLat, lon: setup.homeLon }) &&
    hasValidCoordinates({ lat: setup.destLat, lon: setup.destLon });

  useEffect(() => {
    // Wait for sign-in to settle: signed-in riders land on Browse.
    if (!hydrated || authLoading || initialPageViewSetRef.current) return;
    initialPageViewSetRef.current = true;
    setPageView(
      landingView({
        tripConfigured: configured,
        signedIn: Boolean(user),
        tripUnderWay: Boolean(commitment),
      }),
    );
  }, [hydrated, authLoading, configured, user, commitment]);

  syncStateRef.current = { savedPlaces, alertPrefs, planMode, arriveByInput, setup, configured };
  const { data: browseStations = NO_STATIONS } = useRailStations(hydrated);
  // plan_inbound's station is the *arrival* station. The setup station is
  // nearest the selected origin, so resolve a new one for westbound trips.
  const { data: inboundStation } = useQuery({
    queryKey: ["inbound-arrival-station", tripDirection.to.lat, tripDirection.to.lon],
    enabled: hydrated && configured && inbound && !reverseTrip,
    staleTime: 12 * 60 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("nearest_stop", {
        p_lat: tripDirection.to.lat as number,
        p_lon: tripDirection.to.lon as number,
        p_rail_only: true,
      });
      if (error) throw error;
      if (!data?.[0]) throw new Error("No arrival rail station is available");
      return data[0];
    },
  });
  const arrivalStationId =
    inbound && !reverseTrip ? (inboundStation?.stop_id ?? null) : setup.homeStopId;
  const arrivalStationName =
    inbound && !reverseTrip ? (inboundStation?.stop_name ?? "") : setup.homeStopName;
  // The generalized planner is door-to-door and must be available for every
  // configured trip, even when the selected origin/destination has no nearby
  // rail station. The legacy rail planner below remains optional and can fail
  // without suppressing bus/walk transit.
  // Test regions (San Francisco) have no bus or rail data yet: drive only.
  const transitConfigured = configured && activeRegion().hasTransit;
  // A link-opened trip shows its own screen while the start is found: Browse's checks (its
  // H-1 roads, nearest station, location) would only repeat the trip's own requests.
  const linkHoldsScreen =
    linkTripScreen({
      hasLink: hydrated && linkTrip !== null,
      tripUnderWay: Boolean(commitment),
      status: linkStatus,
    }) !== "none";
  const browseActive = hydrated && !linkHoldsScreen && (!configured || pageView === "browse");
  // A committed drive is what turns on live GPS on the map and the rolling
  // 2-minute traffic refresh; both stop the moment the lock is released.
  const lockedMode = commitment?.mode ?? null;
  const drivingCommitted = lockedMode === "drive" && configured && !browseActive;
  const nowSeconds = honoluluSeconds(now);
  const afterSeconds = Math.floor(nowSeconds / 60) * 60;
  const lastOnlineScheduleSeconds = useRef<number | null>(null);
  if (online) lastOnlineScheduleSeconds.current = afterSeconds;
  // Keep schedule query keys on their last successful minute while offline,
  // so React Query continues showing the cached itinerary and nearby arrivals.
  const scheduleAfterSeconds = online
    ? afterSeconds
    : (lastOnlineScheduleSeconds.current ?? afterSeconds);
  // Where today's car is. With station driving enabled, an unrecorded return
  // starts with the car at the home station; an explicit same-day location wins.
  // What works for this trip, asked once when a trip starts. It is an input to
  // the planner (which kinds of itinerary may be built), never a verdict: Nalu
  // still compares everything the answer allows. One answer covers the whole
  // trip, so switching between Work and Home keeps it; End trip forgets it. It
  // is held in memory only, so closing the app forgets it too.
  const [accessAnswer, setAccessAnswer] = useState<TripAccess | null>(null);
  // True while the car answer is the link's own default, not something the rider chose.
  const [accessFromLink, setAccessFromLink] = useState(false);
  // The answer given just before tapping "Change", so the question can show it.
  const [previousAccess, setPreviousAccess] = useState<TripAccess | null>(null);
  const tripAccess: TripAccess | null = hydrated ? accessAnswer : null;
  // Not asked on a trip already under way, or where there is no transit to compare.
  const needsAccessAnswer =
    hydrated && configured && activeRegion().hasTransit && !commitment && tripAccess === null;
  const resources = accessResources(tripAccess ?? "vehicle");
  function forgetTripAccess() {
    setAccessAnswer(null);
    setPreviousAccess(null);
  }
  // Left unused for hours (in the background or with the screen off), the
  // answer is forgotten so the next trip asks again. A trip under way keeps it.
  const hiddenAtRef = useRef<number | null>(null);
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAtRef.current = Date.now();
        return;
      }
      if (tripAccessExpired(hiddenAtRef.current, Date.now(), Boolean(commitment)))
        forgetTripAccess();
      hiddenAtRef.current = null;
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [commitment]);
  function chooseTripAccess(next: TripAccess | null) {
    setPreviousAccess(next === null ? tripAccess : null);
    setAccessFromLink(accessIsLinkDefault("rider-chose"));
    if (next) track("trip_access_answered", { answer: next });
    setAccessAnswer(next);
    setChosenCard(null);
  }

  // A door-to-door car trip is compared whenever a car can carry the rider:
  // driving themselves, or as a passenger.
  const driveAvailable = carTripAvailable(resources);
  // How a vehicle may reach a Skyline station: park it, be dropped off, or not at all.
  const vehicleToSkyline = vehicleToStation(resources);

  function rememberBrowseStation(next: BrowseStation) {
    setBrowseStation(next);
    window.localStorage.setItem(BROWSE_STATION_KEY, JSON.stringify(next));
  }

  // Older saved trips only stored one stop; fill in the directional pair once.
  useEffect(() => {
    if (!hydrated || !setup.destLat || !setup.destLon || setup.destReturnStopId) return;
    let cancelled = false;
    (async () => {
      const [arriving, boarding] = await Promise.all([
        supabase.rpc("directional_dest_stop", {
          p_lat: setup.destLat!,
          p_lon: setup.destLon!,
          p_toward_rail: false,
        }),
        supabase.rpc("directional_dest_stop", {
          p_lat: setup.destLat!,
          p_lon: setup.destLon!,
          p_toward_rail: true,
        }),
      ]);
      const out = arriving.data?.[0];
      const back = boarding.data?.[0];
      if (cancelled || !back) return;
      setSetup((current) => ({
        ...current,
        destStopId: out?.stop_id ?? current.destStopId,
        destStopName: out?.stop_name ?? current.destStopName,
        destStopWalkM: out ? Number(out.distance_m) : current.destStopWalkM,
        destReturnStopId: back?.stop_id ?? "",
        destReturnStopName: back?.stop_name ?? "",
        destReturnWalkM: Number(back?.distance_m ?? 0),
      }));
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, setup.destLat, setup.destLon, setup.destReturnStopId]);

  // Dismissed setup still works: use location only to choose the closest rail station.
  useEffect(() => {
    if (!browseActive || onboardingOpen || browseStation || browseLocationDenied) return;
    if (!navigator.geolocation) {
      setBrowseLocationDenied(true);
      window.localStorage.setItem(BROWSE_LOCATION_DENIED_KEY, "1");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        const { data, error } = await supabase.rpc("nearest_stop", {
          p_lat: lat,
          p_lon: lon,
          p_rail_only: true,
        });
        const nearest = data?.[0];
        if (error || !nearest) {
          setBrowseLocationDenied(true);
          window.localStorage.setItem(BROWSE_LOCATION_DENIED_KEY, "1");
          return;
        }
        rememberBrowseStation({
          stopId: nearest.stop_id,
          stopName: nearest.stop_name ?? "",
          lat: Number(nearest.stop_lat),
          lon: Number(nearest.stop_lon),
          userLat: lat,
          userLon: lon,
        });
      },
      (error) => {
        setBrowseLocationDenied(true);
        window.localStorage.setItem(BROWSE_LOCATION_DENIED_KEY, "1");
        if (isPermissionDeniedError(error)) recordLocationDenied();
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  }, [browseActive, onboardingOpen, browseStation, browseLocationDenied]);

  // If location is unavailable, derive the west-side default from live station
  // coordinates rather than pinning a station name or id into the app.
  useEffect(() => {
    if (!browseActive || !browseLocationDenied || browseStation || browseStations.length === 0)
      return;
    const nearest = browseStations
      .filter((station) => station.stop_lat !== null && station.stop_lon !== null)
      .map((station) => ({
        station,
        distance: distanceM(KAPOLEI_POINT, {
          lat: Number(station.stop_lat),
          lon: Number(station.stop_lon),
        }),
      }))
      .sort((a, b) => a.distance - b.distance)[0]?.station;
    if (!nearest) return;
    rememberBrowseStation({
      stopId: nearest.stop_id,
      stopName: nearest.stop_name ?? "",
      lat: Number(nearest.stop_lat),
      lon: Number(nearest.stop_lon),
    });
  }, [browseActive, browseLocationDenied, browseStation, browseStations]);

  const {
    data: browseDepartures = [],
    isLoading: browseDeparturesLoading,
    isError: browseDeparturesFailed,
    refetch: refetchBrowseDepartures,
  } = useQuery({
    queryKey: ["browse-departures", browseStation?.stopId, Math.floor(scheduleAfterSeconds / 60)],
    enabled: browseActive && Boolean(browseStation?.stopId),
    staleTime: 120_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("rail_departures", {
        p_home_stop: browseStation?.stopId as string,
        p_after_seconds: scheduleAfterSeconds,
        p_limit: 3,
      });
      if (error) throw error;
      return (data ?? []) as BrowseDeparture[];
    },
  });

  const browseDirections = useMemo(() => {
    const here = stationLabel(browseStation?.stopName).toLowerCase();
    // One section per physical line direction; headsign variants are not directions.
    const groups = new Map<string, BrowseDeparture[]>();
    for (const departure of browseDepartures) {
      // Never head a direction with the station the rider is standing at.
      const label = stationLabel(departure.trip_headsign).toLowerCase();
      if (here && label && label === here) continue;
      const key = `${departure.route_id}-${departure.direction_id ?? "x"}`;
      const group = groups.get(key) ?? [];
      if (group.length < 3) group.push(departure);
      groups.set(key, group);
    }
    return Array.from(groups.values());
  }, [browseDepartures, browseStation?.stopName]);

  const browseUserPoint = useMemo(() => {
    if (browseStation?.userLat == null || browseStation.userLon == null) return null;
    return { lat: browseStation.userLat, lon: browseStation.userLon };
  }, [browseStation?.userLat, browseStation?.userLon]);

  // Station card: far riders see a compact pill; long walks get TheBus feeders.
  const [stationExpanded, setStationExpanded] = useState(false);
  const browseFar = Boolean(
    browseUserPoint && browseStation && distanceM(browseUserPoint, browseStation) > 2414,
  );
  const browseWalkMinutes =
    browseUserPoint && browseStation
      ? walkingEstimate(browseUserPoint, browseStation).minutes
      : null;
  const trainsEveryMinutes = useMemo(() => {
    const gaps = browseDirections
      .map((d) =>
        d[0] && d[1] ? Math.round((d[1].departure_seconds - d[0].departure_seconds) / 60) : null,
      )
      .filter((g): g is number => g !== null && g > 0 && g < 60);
    // Prefer actual GTFS departure gaps. If the station query is temporarily
    // empty, use the documented Skyline system headway rather than hiding the
    // useful cadence entirely. This is a frequency fallback, not live tracking.
    return gaps.length
      ? Math.min(...gaps)
      : browseStation
        ? skylineFallbackHeadwayMinutes(browseStation.stopName)
        : null;
  }, [browseDirections, browseStation?.stopName]);
  const { data: feederBuses = [] } = useQuery({
    queryKey: [
      "feeder-bus",
      browseStation?.stopId,
      browseUserPoint?.lat.toFixed(3),
      browseUserPoint?.lon.toFixed(3),
      Math.floor(scheduleAfterSeconds / 300),
    ],
    enabled:
      browseActive && Boolean(browseStation && browseUserPoint) && (browseWalkMinutes ?? 0) > 18,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("feeder_bus_to_station", {
        p_lat: browseUserPoint!.lat,
        p_lon: browseUserPoint!.lon,
        p_station: browseStation!.stopId,
        p_after_seconds: scheduleAfterSeconds,
      });
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: parkingRows = [] } = useQuery({
    queryKey: ["station-parking"],
    staleTime: 60 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("station_parking").select("*");
      if (error) throw error;
      return data ?? [];
    },
  });
  const stationParking = useMemo(() => {
    const name = (browseStation?.stopName ?? "").toLowerCase();
    return parkingRows.find((row) => name.includes(row.name_match)) ?? null;
  }, [parkingRows, browseStation?.stopName]);
  const browseHome = useMemo(() => {
    const p = findByKind(savedPlaces, "home");
    return p && p.lat != null && p.lon != null ? { lat: p.lat, lon: p.lon, label: p.label } : null;
  }, [savedPlaces]);
  const browseWork = useMemo(() => {
    const p = findByKind(savedPlaces, "work");
    return p && p.lat != null && p.lon != null ? { lat: p.lat, lon: p.lon, label: p.label } : null;
  }, [savedPlaces]);

  const { data: nearbyStops = [], isLoading: nearbyStopsLoading } = useQuery({
    queryKey: [
      "nearby-transit-stops",
      browseUserPoint?.lat.toFixed(5),
      browseUserPoint?.lon.toFixed(5),
      Math.floor(scheduleAfterSeconds / 60),
    ],
    enabled: browseActive && Boolean(browseUserPoint),
    staleTime: 120_000,
    refetchInterval: 60_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const point = browseUserPoint as Coords;
      const { data, error } = await supabase.rpc("nearby_transit_stops", {
        p_lat: point.lat,
        p_lon: point.lon,
        p_after_seconds: scheduleAfterSeconds,
        p_rail_limit: 2,
        p_bus_limit: 5,
      });
      if (error) throw error;
      // Closest first, so a 1-minute stop never sits below a 39-minute walk.
      return (data ?? [])
        .map((row): NearbyStop => ({
          stopId: row.stop_id,
          stopName: row.stop_name ?? "",
          lat: Number(row.stop_lat),
          lon: Number(row.stop_lon),
          routeType: row.route_type,
          distanceM: Number(row.distance_m),
          arrivals: Array.isArray(row.arrivals) ? (row.arrivals as NearbyArrival[]) : [],
        }))
        .sort((x, y) => x.distanceM - y.distanceM);
    },
  });

  useEffect(() => {
    if (!nearbyStops.length) return;
    if (
      !selectedNearbyStopId ||
      !nearbyStops.some((stop) => stop.stopId === selectedNearbyStopId)
    ) {
      setSelectedNearbyStopId(nearbyStops[0]?.stopId ?? null);
    }
  }, [nearbyStops, selectedNearbyStopId]);

  const selectedNearbyStop =
    nearbyStops.find((stop) => stop.stopId === selectedNearbyStopId) ?? nearbyStops[0] ?? null;

  const arriveByTarget = parseClockInput(arriveByInput);
  const futureTrafficWindow = useRef(createClientRateWindow(8_000));
  const [settledTrafficTarget, setSettledTrafficTarget] = useState<number | null>(null);
  // Rail planning updates immediately; the more expensive future TomTom request
  // waits for typing to settle and for the previous traffic lookup's cooldown.
  useEffect(() => {
    setSettledTrafficTarget(null);
    if (planMode !== "arrive-by" || arriveByTarget === null) return;
    let rateTimer: number | undefined;
    const debounceTimer = window.setTimeout(() => {
      rateTimer = window.setTimeout(
        () => setSettledTrafficTarget(arriveByTarget),
        futureTrafficWindow.current.remainingMs(Date.now()),
      );
    }, 500);
    return () => {
      window.clearTimeout(debounceTimer);
      if (rateTimer !== undefined) window.clearTimeout(rateTimer);
    };
  }, [planMode, arriveByTarget]);
  // While a drive is navigated the trip search is not re-run every minute
  // (database load; it fails on weak signal): it moves at most every 60 s (5 min while navigating).
  // The drive time, ETA and verdict inputs come from their own queries.
  const planMinuteRef = useRef<{ value: number; at: number } | null>(null);
  planMinuteRef.current = throttledPlanMinute(
    planMinuteRef.current,
    scheduleAfterSeconds,
    Date.now(),
    drivingCommitted,
    // Idle trip screen: no re-plan while the tab is hidden, and one at most every 60 s (5 min while navigating).
    { hidden: typeof document !== "undefined" && document.visibilityState === "hidden" },
  );
  const planScheduleAfterSeconds = planMinuteRef.current.value;
  const planKey = [
    "trip",
    inbound ? "inbound" : "outbound",
    tripDirection.from.lat,
    tripDirection.from.lon,
    tripDirection.to.lat,
    tripDirection.to.lon,
    arrivalStationId,
    setup.homeStopId,
    setup.destStopId,
    `access:${vehicleToSkyline}`,
    browseStations.length,
    planScheduleAfterSeconds,
    planMode,
    planMode === "arrive-by" ? arriveByTarget : null,
  ];
  const {
    data: planResult,
    isLoading: planLoading,
    isError: planFailed,
    isPlaceholderData: planPlaceholder,
    dataUpdatedAt: optionsFetchedAt,
    refetch: refetchPlan,
  } = useQuery({
    queryKey: planKey,
    // Wait for the answer: it decides which itineraries may be built.
    enabled: hydrated && transitConfigured && !needsAccessAnswer,
    staleTime: 120_000,
    // Keep the last result on screen while a refresh loads, but only for the
    // same trip: never carry another direction's or another answer's itineraries
    // over (going home must not show the trip out; a bus rider no car leg).
    placeholderData: (previous, previousQuery) =>
      previousQuery && sameTrip(previousQuery.queryKey, planKey) ? previous : undefined,
    queryFn: () =>
      planTrip({
        arrivalStationId,
        arriveByTarget,
        browseStations,
        vehicleToStation: vehicleToSkyline,
        inbound,
        now,
        nowSeconds,
        planMode,
        scheduleAfterSeconds: planScheduleAfterSeconds,
        setup,
        tripDirection,
      }),
  });
  // The arrival-station lookup is auxiliary for inbound rail planning. It must
  // never make a valid door-to-door transit search appear unavailable.
  const optionsLoading = planLoading;
  const optionsFailed = planFailed;
  // A bus that already left is never shown as catchable, whatever age the search is.
  const options = useMemo(
    () => dropDeparted(planResult?.options ?? [], nowSeconds),
    [planResult, nowSeconds],
  );
  // Which rows' searches failed or ran out of time (the rest came back fine).
  const skylineUnchecked = optionsFailed || Boolean(planResult?.unchecked.skyline);
  const busUnchecked = optionsFailed || Boolean(planResult?.unchecked.bus);
  const { data: transitDiagnostic } = useQuery({
    queryKey: [
      "transit-diagnostic",
      tripDirection.from.lat,
      tripDirection.from.lon,
      tripDirection.to.lat,
      tripDirection.to.lon,
      scheduleAfterSeconds,
    ],
    enabled:
      hydrated &&
      configured &&
      !planLoading &&
      options.length === 0 &&
      tripDirection.from.lat !== null &&
      tripDirection.to.lat !== null,
    staleTime: 60_000,
    retry: false,
    queryFn: async () => {
      const diagnoseTransitGeneral = plannerRpc as unknown as (
        functionName: string,
        args: Record<string, number>,
      ) => Promise<{ data: string | null; error: unknown }>;
      const { data, error } = await diagnoseTransitGeneral("diagnose_transit_general", {
        p_origin_lat: tripDirection.from.lat as number,
        p_origin_lon: tripDirection.from.lon as number,
        p_dest_lat: tripDirection.to.lat as number,
        p_dest_lon: tripDirection.to.lon as number,
        p_after_seconds: scheduleAfterSeconds,
      });
      if (error) throw error;
      return typeof data === "string" ? data : "UNKNOWN";
    },
  });

  // Options arrive in earliest-door-arrival order, except that trips whose extra
  // transfers save too little (extraTransfers) come after the simpler ones: the
  // pick is the earliest simpler trip, and those stay available by choice.
  const earliest = options[0];
  const [selectedDeparture, setSelectedDeparture] = useState<string | null>(null);
  useEffect(() => {
    // A locked transit trip keeps its itinerary even as fresher options arrive.
    // In browse/inspection mode, keep a user's selected departure while it is
    // still present in the refreshed option set. Do not let background polling
    // collapse what they are reading.
    if (commitment?.mode === "transit") return;
    if (
      selectedDeparture !== null &&
      options.some((option) => optionIdentity(option) === selectedDeparture)
    )
      return;
    setSelectedDeparture(null);
  }, [inbound, options, selectedDeparture, commitment]);
  // The way to travel the rider tapped (Drive / Skyline / Bus). It is
  // kept when that departure leaves, so a rider without a car is never moved
  // onto a car trip, and cleared for a new destination.
  const [chosenCard, setChosenCard] = useState<TripChoiceKey | null>(null);
  const choicePicks = transitChoices(options, planMode === "arrive-by" ? arriveByTarget : null);
  const chosenCardOption =
    chosenCard === "bus"
      ? choicePicks.bus.option
      : chosenCard === "skyline"
        ? choicePicks.skyline.option
        : null;
  const liveBest =
    options.find((option) => optionIdentity(option) === selectedDeparture) ??
    chosenCardOption ??
    earliest;
  // While riding, the itinerary on screen is the one boarded — including its
  // transfers — not whatever is fastest to leave now.
  // Its times count from the day it was boarded, so a trip that runs past
  // midnight moves back a day to line up with the clock.
  const lockedOption = commitment?.mode === "transit" ? lockedOptionRef.current : null;
  const daysSinceBoarded = commitment ? honoluluDaysBetween(new Date(commitment.at), now) : 0;
  const lockedOnClock = useMemo(
    () => (lockedOption ? shiftOptionDays(lockedOption, -daysSinceBoarded) : null),
    [lockedOption, daysSinceBoarded],
  );
  const best = lockedOnClock ?? liveBest;
  lockedItineraryCandidate.current = liveBest ?? null;

  // Any trip that rides Skyline is "Skyline" everywhere, however the rider
  // reaches the station (on foot, by bus, by car); the rest stay on the bus.
  const transitLabel = best?.legs.some((leg) => leg.mode === "rail")
    ? "Skyline"
    : best?.legs.some((leg) => leg.mode === "bus")
      ? "Bus"
      : "Transit";
  const transitUsesRail = best?.legs.some((leg) => leg.mode === "rail") ?? false;
  const transitUsesBus = best?.legs.some((leg) => leg.mode === "bus") ?? false;

  const stationCoords = browseStations;
  /* One authoritative rail-station query serves browse, setup, maps and planning. */
  // Stable between renders so the map and timeline memos only recompute when stations change.
  const stationPoint = useCallback(
    (name: string | null | undefined, stopId?: string | null): Coords | null => {
      // GTFS stop id first; the name is only a fallback for legs without one.
      const byId = stopId ? stationCoords.find((station) => station.stop_id === stopId) : undefined;
      if (byId && byId.stop_lat !== null && byId.stop_lon !== null)
        return { lat: Number(byId.stop_lat), lon: Number(byId.stop_lon) };
      if (!name) return null;
      const wanted = name.trim().toLowerCase();
      const hit = stationCoords.find(
        (station) => (station.stop_name ?? "").trim().toLowerCase() === wanted,
      );
      if (!hit || hit.stop_lat === null || hit.stop_lon === null) return null;
      return { lat: Number(hit.stop_lat), lon: Number(hit.stop_lon) };
    },
    [stationCoords],
  );

  // GTFS stop ids identify a stop; names are ambiguous and are for display only.
  const itineraryStopIds = useMemo(
    () =>
      Array.from(
        new Set(
          (best?.legs ?? [])
            .flatMap((leg) => [leg.from_stop_id, leg.to_stop_id])
            .filter((id): id is string => Boolean(id)),
        ),
      ),
    [best],
  );
  const itineraryStopNames = useMemo(
    () =>
      Array.from(
        new Set(
          (best?.legs ?? [])
            .flatMap((leg) => [leg.from, leg.to])
            .filter((name): name is string => Boolean(name)),
        ),
      ),
    [best],
  );
  const { data: itineraryStopCoords = [] } = useQuery({
    queryKey: ["itinerary-stop-coords", itineraryStopIds, itineraryStopNames],
    enabled: configured && (itineraryStopIds.length > 0 || itineraryStopNames.length > 0),
    staleTime: 6 * 60 * 60_000,
    queryFn: async () => {
      const query = supabase.from("stops").select("stop_id,stop_name,stop_lat,stop_lon");
      const { data, error } = itineraryStopIds.length
        ? await query.in("stop_id", itineraryStopIds)
        : await query.in("stop_name", itineraryStopNames);
      if (error) throw error;
      return data ?? [];
    },
  });

  // The Skyline alignment in running order, straight from the feed.
  const { data: railLine = [] } = useQuery({
    queryKey: ["rail-line-stations"],
    enabled: configured,
    staleTime: 6 * 60 * 60_000,
    queryFn: async (): Promise<RailLineStation[]> => {
      const { data, error } = await supabase.rpc("rail_line_stations");
      if (error) throw error;
      return (data ?? []) as RailLineStation[];
    },
  });

  const { data: itineraryLegSequences = [] } = useQuery({
    queryKey: [
      "itinerary-leg-sequences",
      best?.legs.map((leg) => [
        leg.from_stop_id,
        leg.to_stop_id,
        leg.depart_seconds,
        leg.route_short,
        leg.mode,
      ]),
    ],
    enabled:
      configured &&
      Boolean(
        best?.legs.some(
          (leg) => (leg.mode === "rail" || leg.mode === "bus") && leg.depart_seconds !== null,
        ),
      ),
    staleTime: 30 * 60_000,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<TransitLegSequence[]> => {
      if (!best) return [];
      const sequences = await Promise.all(
        best.legs.map(async (leg, legIndex) => {
          if (
            (leg.mode !== "rail" && leg.mode !== "bus") ||
            !leg.from ||
            !leg.to ||
            leg.depart_seconds === null
          )
            return null;
          const sequenceArgs = {
            p_from_name: leg.from,
            p_to_name: leg.to,
            p_depart_seconds: leg.depart_seconds,
            ...(leg.mode === "bus" && leg.route_short ? { p_route_short: leg.route_short } : {}),
            p_rail: leg.mode === "rail",
            p_tolerance_seconds: 300,
          };
          let { data, error } = await supabase.rpc("leg_stop_sequence", sequenceArgs);
          // The planner and GTFS feed can be a few minutes apart. For buses,
          // retry with a wider window while keeping the route constrained.
          // Never fall back to a straight line: missing GTFS geometry must not
          // become a misleading route across the map.
          if (
            (error || !data?.length) &&
            leg.mode === "bus" &&
            leg.route_short &&
            leg.depart_seconds !== null
          ) {
            const retry = await supabase.rpc("leg_stop_sequence", {
              ...sequenceArgs,
              p_tolerance_seconds: 1800,
            });
            data = retry.data;
            error = retry.error;
          }
          // One unmatched leg must never wipe out the geometry of the others.
          if (error) return null;
          const points = (data ?? []).flatMap((row) =>
            row.stop_lat === null || row.stop_lon === null
              ? []
              : [
                  {
                    stopId: row.stop_id,
                    stopName: row.stop_name ?? "",
                    lat: Number(row.stop_lat),
                    lon: Number(row.stop_lon),
                  },
                ],
          );
          return points.length > 1 ? { legIndex, mode: leg.mode, points } : null;
        }),
      );
      return sequences.filter((sequence): sequence is TransitLegSequence => sequence !== null);
    },
  });

  const plannedBusLeg =
    best?.legs.find((leg) => leg.mode === "bus" && leg.kind === "connect") ??
    best?.legs.find((leg) => leg.mode === "bus") ??
    null;
  const busStopName = plannedBusLeg?.from;
  // Prefer the planner's own stop id; fall back to the name only for legacy rows.
  const plannedBusStopId = plannedBusLeg?.from_stop_id ?? null;
  const { data: lookedUpBusStopId = null } = useQuery({
    queryKey: ["active-bus-stop", busStopName],
    enabled: Boolean(busStopName) && !plannedBusStopId,
    staleTime: 3 * 60 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stops")
        .select("stop_id")
        .eq("stop_name", busStopName as string)
        .limit(1);
      if (error) throw error;
      return data?.[0]?.stop_id ?? null;
    },
  });
  const activeBusStopId = plannedBusStopId ?? lookedUpBusStopId;

  const busTarget: BusStopTarget | null = activeBusStopId
    ? {
        stopId: activeBusStopId,
        scheduled: plannedBusLeg?.depart_seconds
          ? [
              {
                routeShortName: plannedBusLeg.route_short,
                headsign: plannedBusLeg.headsign,
                scheduledSeconds: plannedBusLeg.depart_seconds,
              },
            ]
          : [],
      }
    : null;
  const fetchBusArrivals = useServerFn(busArrivals);
  const { data: liveBus, isFetching: liveBusRefreshing } = useQuery({
    queryKey: ["hea-arrivals", busTarget?.stopId, busTarget?.scheduled],
    enabled: Boolean(busTarget),
    staleTime: 30_000,
    refetchInterval: 30_000,
    placeholderData: keepPreviousData,
    retry: false,
    queryFn: () => fetchBusArrivals({ data: busTarget as BusStopTarget }),
  });
  const confirmedBusArrival =
    plannedBusLeg && liveBus
      ? matchLiveArrival(
          liveBus,
          plannedBusLeg.route_short,
          plannedBusLeg.headsign,
          plannedBusLeg.depart_seconds,
        )
      : null;

  // --- Automatic "approaching your stop" tracking -------------------------
  // No button: whenever the current plan has a transit leg underway, follow it
  // with GPS when granted and fall back to the timetable when it is not.
  const activeTransitLeg = useMemo(() => {
    if (!best || commitment?.mode !== "transit") return null;
    return (
      best.legs.find(
        (leg) =>
          (leg.mode === "bus" || leg.mode === "rail") &&
          leg.depart_seconds !== null &&
          leg.arrive_seconds !== null &&
          nowSeconds >= leg.depart_seconds - 60 &&
          nowSeconds <= leg.arrive_seconds + 60,
      ) ?? null
    );
  }, [best, nowSeconds, commitment?.mode]);

  const { data: legStops = [] } = useQuery({
    queryKey: [
      "leg-stop-sequence",
      activeTransitLeg?.from,
      activeTransitLeg?.to,
      activeTransitLeg?.depart_seconds,
      activeTransitLeg?.route_short,
      activeTransitLeg?.mode,
    ],
    enabled: Boolean(
      activeTransitLeg?.from && activeTransitLeg?.to && activeTransitLeg?.depart_seconds !== null,
    ),
    staleTime: 30 * 60_000,
    queryFn: async () => {
      const leg = activeTransitLeg as Leg;
      const { data, error } = await supabase.rpc("leg_stop_sequence", {
        p_from_name: leg.from as string,
        p_to_name: leg.to as string,
        p_depart_seconds: leg.depart_seconds as number,
        ...(leg.mode === "bus" && leg.route_short ? { p_route_short: leg.route_short } : {}),
        p_rail: leg.mode === "rail",
        // Small schedule variance between the planned leg and the timetable must
        // not leave a rider with no stop list at all.
        p_tolerance_seconds: 300,
      });

      if (error) throw error;
      return (data ?? []).map((row) => ({
        stopId: row.stop_id,
        stopName: row.stop_name ?? "",
        lat: row.stop_lat === null ? null : Number(row.stop_lat),
        lon: row.stop_lon === null ? null : Number(row.stop_lon),
        arriveSeconds: row.arrival_seconds,
        isAlight: row.is_alight,
      }));
    },
  });

  const [riderPoint, setRiderPoint] = useState<Coords | null>(null);
  const [riderHeading, setRiderHeading] = useState<number | null>(null);
  const [riderSpeed, setRiderSpeed] = useState<number | null>(null);
  const [riderAccuracy, setRiderAccuracy] = useState<number | null>(null);
  const riderFixTimestamp = useRef<number | null>(null);
  const acceptedNavFix = useRef<{ point: Coords; timestamp: number } | null>(null);
  const distanceTrend = useRef<number[]>([]);
  // High-accuracy GPS is the biggest battery cost in the app, so it runs only
  // while a saved trip is actually underway — on a bus or train, or on a drive
  // the commuter has committed to — and is released the moment the leg ends,
  // the lock is released, the trip is ended, or the screen unmounts.
  useEffect(() => {
    const trackingWanted =
      (Boolean(activeTransitLeg) || drivingCommitted) && configured && !browseActive;
    if (!trackingWanted || !navigator.geolocation) {
      setRiderPoint(null);
      setRiderHeading(null);
      setRiderSpeed(null);
      setRiderAccuracy(null);
      riderFixTimestamp.current = null;
      return;
    }
    const watch = navigator.geolocation.watchPosition(
      (position) => {
        const point = { lat: position.coords.latitude, lon: position.coords.longitude };
        const nextFix = {
          point,
          timestamp: position.timestamp,
          accuracy: position.coords.accuracy,
        };
        if (!isUsableNavigationFix(acceptedNavFix.current, nextFix)) return;
        acceptedNavFix.current = { point, timestamp: position.timestamp };
        setRiderPoint(point);
        const heading = position.coords.heading;
        setRiderHeading(typeof heading === "number" && !Number.isNaN(heading) ? heading : null);
        const speed = position.coords.speed;
        setRiderSpeed(typeof speed === "number" && !Number.isNaN(speed) ? speed : null);
        setRiderAccuracy(position.coords.accuracy);
        riderFixTimestamp.current = position.timestamp;
      },
      (error) => {
        setRiderPoint(null);
        setRiderHeading(null);
        if (isPermissionDeniedError(error)) recordLocationDenied();
      },
      { enableHighAccuracy: true, maximumAge: 15_000, timeout: 20_000 },
    );
    // Waking from the lock screen: grab a fresh fix right away (the last one
    // may be minutes old, so skip the jump filter) and let the camera ease back.
    const onResume = () => {
      if (document.visibilityState !== "visible") return;
      debugLog("resume");
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const point = { lat: position.coords.latitude, lon: position.coords.longitude };
          if (!Number.isFinite(position.coords.accuracy) || position.coords.accuracy > 80) return;
          acceptedNavFix.current = { point, timestamp: position.timestamp };
          setRiderPoint(point);
          setRiderAccuracy(position.coords.accuracy);
          riderFixTimestamp.current = position.timestamp;
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 0, timeout: 10_000 },
      );
    };
    document.addEventListener("visibilitychange", onResume);
    window.addEventListener("pageshow", onResume);
    return () => {
      document.removeEventListener("visibilitychange", onResume);
      window.removeEventListener("pageshow", onResume);
      navigator.geolocation.clearWatch(watch);
      setRiderPoint(null);
      setRiderHeading(null);
      setRiderSpeed(null);
      setRiderAccuracy(null);
      riderFixTimestamp.current = null;
      acceptedNavFix.current = null;
    };
  }, [activeTransitLeg, drivingCommitted, configured, browseActive]);

  // Legs change: start the distance history over so an old ride cannot trigger
  // a "passed your stop" notice on the next one.
  const legKey = activeTransitLeg
    ? `${activeTransitLeg.from}-${activeTransitLeg.depart_seconds}`
    : null;
  useEffect(() => {
    distanceTrend.current = [];
  }, [legKey]);

  const alightPoint = useMemo(() => {
    const alight = legStops.find((stop) => stop.isAlight) ?? legStops[legStops.length - 1];
    return alight && alight.lat !== null && alight.lon !== null
      ? { lat: alight.lat, lon: alight.lon }
      : null;
  }, [legStops]);
  useEffect(() => {
    if (!riderPoint || !alightPoint) return;
    const distance = distanceM(riderPoint, alightPoint);
    const trend = distanceTrend.current;
    if (trend[trend.length - 1] !== distance) {
      distanceTrend.current = [...trend, distance].slice(-4);
    }
  }, [riderPoint, alightPoint]);

  const previousApproachState = useRef<ApproachState | null>(null);
  // Where the rider is along the leg, by GPS when available, otherwise by clock.
  const approach = useMemo(() => {
    if (!activeTransitLeg || legStops.length < 2) return null;
    const result = evaluateApproach({
      stops: legStops.map((stop) => ({
        stopName: stop.stopName,
        lat: stop.lat,
        lon: stop.lon,
        arriveSeconds: stop.arriveSeconds,
        isAlight: stop.isAlight,
      })),
      nowSeconds,
      rider: riderPoint,
      distanceTrend: distanceTrend.current,
      previousState: previousApproachState.current,
    });
    if (!result) return null;
    return {
      ...result,
      key: `${activeTransitLeg.from}-${activeTransitLeg.depart_seconds}`,
      vehicle: (activeTransitLeg.mode === "rail" ? "rail" : "bus") as "bus" | "rail",
    };
  }, [activeTransitLeg, legStops, riderPoint, nowSeconds]);
  useEffect(() => {
    previousApproachState.current = approach?.state ?? null;
  }, [approach?.state]);

  useEffect(() => {
    setAlertPrefs(parseAlertPrefs(window.localStorage.getItem(ALERT_PREFS_KEY)));
  }, []);
  function saveAlertPrefs(next: AlertPrefs) {
    setAlertPrefs(next);
    window.localStorage.setItem(ALERT_PREFS_KEY, JSON.stringify(next));
  }

  const [approachDismissed, setApproachDismissed] = useState<string | null>(null);
  const lastPulse = useRef<string | null>(null);
  useEffect(() => {
    if (!approach || (approach.state !== "ready" && approach.state !== "urgent")) return;
    if (!gate.allows("riding_alerts")) return;
    const pulseKey = `${approach.key}-${approach.state}`;
    if (lastPulse.current === pulseKey) return;
    lastPulse.current = pulseKey;
    const urgent = approach.state === "urgent";
    if (alertPrefs.haptics) navigator.vibrate?.(urgent ? [200, 100, 200] : [140, 80, 140]);
    if (alertPrefs.sound) {
      playChime();
      speakCommuteAlert(
        urgent
          ? `Approaching your stop: ${approach.alightName}. Pull cord now.`
          : `Approaching your stop: ${approach.alightName}. Get ready.`,
      );
    }
    postCommuteNotification(
      urgent
        ? `Next stop is yours: ${approach.alightName}`
        : `Pull cord next: ${approach.alightName}`,
      urgent ? "Pull cord now." : "Get ready to exit.",
      `nalu-transit-${approach.key}-${approach.state}`,
    );
  }, [approach, alertPrefs.haptics, alertPrefs.sound]);
  // On a leg change the banner clears unless the rider asked to keep it.
  useEffect(() => {
    if (!alertPrefs.keepOnTransfer) setApproachDismissed(null);
  }, [legKey, alertPrefs.keepOnTransfer]);
  // "Get off in 2 stops" alerts are part of Plus.
  const ridingAlerts = gate.allows("riding_alerts");
  const showApproach =
    ridingAlerts &&
    Boolean(approach) &&
    approachDismissed !== `${approach?.key}-${approach?.state}`;

  // Real driving time between the two points that matter for this direction.
  const driveFrom = tripDirection.from;
  const driveTo = tripDirection.to;
  const rawFetchDriveTime = useServerFn(driveTime);
  const fetchDriveTime = async (
    input: Parameters<typeof rawFetchDriveTime>[0],
  ): Promise<DriveTime> => {
    const result = await rawFetchDriveTime(input);
    if (!result) throw new Error("Drive routing temporarily unavailable");
    return result;
  };
  const lookupDrive = (from: Coords, to: Coords, forceRefresh: boolean) =>
    fetchDriveTime({
      data: {
        fromLat: from.lat,
        fromLon: from.lon,
        toLat: to.lat,
        toLon: to.lon,
        forceRefresh: forceRefresh || takeForcedTrafficRefresh(),
      },
    });
  /**
   * Starts the drive time for a trip the moment both ends are known, in parallel with the
   * transit-stop lookups, under the same query key the trip screen reads, so the screen finds it
   * already running (or done) instead of starting it after setup. Same request, same cache; one call.
   */
  const startDriveLookup = (origin: Coords, destination: Coords) => {
    // The key comes from the same direction rule the screen uses. saveSetup clears any manual
    // direction first, so only the saved-Home rule applies, exactly as at the next render.
    const { from, to } = resolveTripDirection({
      origin: { lat: origin.lat, lon: origin.lon },
      destination: { lat: destination.lat, lon: destination.lon },
      savedHome: findByKind(savedPlaces, "home"),
      manualInbound: null,
    });
    if (from.lat === null || from.lon === null || to.lat === null || to.lon === null) return;
    const [f, t] = [from as Coords, to as Coords];
    void queryClient.prefetchQuery({
      queryKey: ["drive", f.lat, f.lon, t.lat, t.lon],
      staleTime: 5 * 60_000,
      queryFn: () => lookupDrive(f, t, false),
    });
  };
  const lookupOriginAddress = useServerFn(reverseGeocode);
  const {
    data: drive,
    isLoading: driveLoading,
    isError: driveFailed,
  } = useQuery({
    queryKey: ["drive", driveFrom.lat, driveFrom.lon, driveTo.lat, driveTo.lon],
    enabled: hydrated && configured && driveFrom.lat !== null && driveTo.lat !== null,
    // A driver underway gets rolling traffic, congestion and incident updates
    // every 2 minutes; otherwise the slower 5-minute cadence is plenty.
    staleTime: drivingCommitted ? 2 * 60_000 : 5 * 60_000,
    refetchInterval: drivingCommitted ? 2 * 60_000 : 5 * 60_000,
    refetchIntervalInBackground: false,
    retry: 1,
    queryFn: () =>
      lookupDrive(
        { lat: driveFrom.lat as number, lon: driveFrom.lon as number },
        { lat: driveTo.lat as number, lon: driveTo.lon as number },
        drivingCommitted,
      ),
  });

  // ---- Live ETA while underway ----------------------------------------------
  // Re-route only after meaningful progress or the two-minute traffic cadence.
  // This avoids GPS jitter at grid boundaries repeatedly replacing a good path.
  const [liveRouteOrigin, setLiveRouteOrigin] = useState<Coords | null>(null);
  const [rerouteRequest, setRerouteRequest] = useState<{
    point: Coords;
    bearing: number | null;
    nonce: number;
    /** She drove past an exit and stayed on her road: the route must keep her there. */
    declined?: { road: string | null; onRoad: string | null; remainingMin: number };
  } | null>(null);
  const [rerouting, setRerouting] = useState(false);
  const diagnosticsActive = (drivingCommitted || Boolean(activeTransitLeg)) && configured;
  useEffect(() => {
    if (!diagnosticsActive) return;
    startDebugSession();
    debugLog("trip_start", { mode: drivingCommitted ? "drive" : "transit" });
    const onError = (e: ErrorEvent) => {
      debugLog("error", { message: String(e.message).slice(0, 120) });
      void flushDebugLogs("failure");
    };
    window.addEventListener("error", onError);
    return () => {
      window.removeEventListener("error", onError);
      void endDebugSession("trip_end");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diagnosticsActive]);
  const rerouteTimerRef = useRef<number | null>(null);
  const lastRerouteAtRef = useRef(0);
  const liveOriginRef = useRef<Coords | null>(null);
  useEffect(() => {
    if (riderPoint) liveOriginRef.current = riderPoint;
  }, [riderPoint]);
  useEffect(() => {
    if (!drivingCommitted || !riderPoint) {
      setLiveRouteOrigin(null);
      setRerouteRequest(null);
      setRerouting(false);
      return;
    }
    setLiveRouteOrigin((current) =>
      !current || metersBetween(current, riderPoint) >= 800 ? riderPoint : current,
    );
  }, [drivingCommitted, riderPoint]);
  useEffect(() => {
    if (!drivingCommitted) return;
    const timer = window.setInterval(() => {
      const latest = liveOriginRef.current;
      if (latest) setLiveRouteOrigin(latest);
    }, 2 * 60_000);
    return () => window.clearInterval(timer);
  }, [drivingCommitted]);
  // Race guard: every live re-route is stamped with a sequence number and only
  // the newest response ever reaches the screen, so a slow older TomTom reply
  // can't overwrite a fresher ETA.
  const liveSeqRef = useRef(0);
  const navBearingRef = useRef<number | null>(null);
  const tripStartedAtRef = useRef<number | null>(null);
  const offRouteStreakRef = useRef(0);
  const offRouteSinceRef = useRef<number | null>(null);
  const riderAccuracyRef = useRef<number | null>(null);
  const liveAbortRef = useRef<AbortController | null>(null);
  const lastRouteAppliedAtRef = useRef(0);
  // Route commitment (src/lib/route-commitment.ts): the route on screen only
  // changes corridor for a main reason, and a declined exit is remembered.
  const commitMemoryRef = useRef(new CommitmentMemory());
  const navBasisRef = useRef<DriveTime | null>(null);
  const commitIdRef = useRef(0);
  const roadHistoryRef = useRef<Array<DriveTime["path"]>>([]);
  const { data: liveDriveRaw, isError: liveDriveFailed } = useQuery({
    queryKey: [
      "live-drive",
      liveRouteOrigin?.lat,
      liveRouteOrigin?.lon,
      driveTo.lat,
      driveTo.lon,
      rerouteRequest?.nonce ?? 0,
    ],
    enabled: hydrated && Boolean(liveRouteOrigin) && driveTo.lat !== null,
    staleTime: 2 * 60_000,
    refetchInterval: 2 * 60_000,
    refetchIntervalInBackground: false,
    placeholderData: (previous) => previous,
    retry: 1,
    queryFn: async () => {
      const origin = liveRouteOrigin;
      if (!origin) throw new Error("No live position yet.");
      const seq = ++liveSeqRef.current;
      // A reroute's heading is used only while fresh; later refreshes send the current heading.
      const requestBearing = bearingForRouteRequest(rerouteRequest, navBearingRef.current, Date.now());
      // Cancel any older in-flight TomTom request; only the newest fix matters.
      liveAbortRef.current?.abort();
      const controller = new AbortController();
      liveAbortRef.current = controller;
      const baseRequest = {
        fromLat: origin.lat,
        fromLon: origin.lon,
        toLat: driveTo.lat as number,
        toLon: driveTo.lon as number,
        forceRefresh: true,
        ...(requestBearing === null ? {} : { bearing: requestBearing }),
      };
      const fresh = await fetchDriveTime({ signal: controller.signal, data: baseRequest });
      const reroute = rerouteRequest !== null && Date.now() - rerouteRequest.nonce < REROUTE_BEARING_FRESH_MS;
      const resolved = await resolveLiveRoute({
        fresh,
        committed: navBasisRef.current,
        roadHistory: roadHistoryRef.current,
        rider: origin,
        bearing: requestBearing,
        memory: commitMemoryRef.current,
        now: Date.now(),
        declined: reroute ? (rerouteRequest.declined ?? null) : null,
        reroute: reroute && !rerouteRequest.declined,
        // The same request with waypoints on the rider's road: same live traffic, same start.
        fetchVia: async (via) => {
          try {
            return await fetchDriveTime({ signal: controller.signal, data: { ...baseRequest, via } });
          } catch {
            return null;
          }
        },
      });
      commitIdRef.current += 1;
      return { ...resolved.route, seq, commit: { ...resolved.meta, id: commitIdRef.current } };
    },
  });
  const [liveDrive, setLiveDrive] = useState<(typeof liveDriveRaw & object) | null>(null);
  useEffect(() => {
    if (!drivingCommitted) {
      setLiveDrive(null);
      liveAbortRef.current?.abort();
      try {
        window.sessionStorage.removeItem(LIVE_ROUTE_CACHE_KEY);
      } catch {
        // storage unavailable
      }
      return;
    }
    if (!liveDriveRaw) {
      // Cellular dropout or reload: fall back to the last good route so the
      // map and HUD keep working.
      setLiveDrive((current) => {
        if (current) return current;
        try {
          const cached = window.sessionStorage.getItem(LIVE_ROUTE_CACHE_KEY);
          return cached ? (JSON.parse(cached) as never) : null;
        } catch {
          return null;
        }
      });
      return;
    }
    setLiveDrive((current) =>
      current && current.seq >= liveDriveRaw.seq ? current : liveDriveRaw,
    );
    lastRouteAppliedAtRef.current = Date.now();
    try {
      window.sessionStorage.setItem(LIVE_ROUTE_CACHE_KEY, JSON.stringify(liveDriveRaw));
    } catch {
      // quota or private mode
    }
    setRerouting(false);
  }, [liveDriveRaw, drivingCommitted]);
  useEffect(() => {
    if (liveDriveFailed) setRerouting(false);
  }, [liveDriveFailed]);
  // What the commitment logic decided on the last refresh: tell her why a
  // route changed (text + one spoken line), or log quietly when it stayed put.
  const [routeNotice, setRouteNotice] = useState<{ text: string; label: string; compact?: boolean } | null>(null);
  const handledCommitRef = useRef(0);
  const routeNoticeTimerRef = useRef<number | null>(null);
  useEffect(() => {
    const commit = liveDriveRaw?.commit;
    if (!drivingCommitted || !commit || commit.id <= handledCommitRef.current) return;
    handledCommitRef.current = commit.id;
    if (commit.outcome === "keep") {
      if (commit.savesMin !== null) debugLog("route_kept", { savesMin: commit.savesMin, why: commit.why });
      return;
    }
    if (commit.outcome === "propose") {
      debugLog("route_proposed", {
        fromVia: commit.fromVia,
        toVia: commit.toVia,
        savesMin: commit.savesMin,
        reason: commit.reason,
        text: commit.spoken.slice(0, 120),
      });
      setRouteNotice({ text: commit.hud, label: "Faster route", compact: true });
    } else if (commit.outcome === "declined-stay") {
      debugLog("route_switched", { via: commit.road, plusMin: commit.plusMin, text: commit.spoken.slice(0, 120) });
      setRouteNotice({ text: commit.hud, label: "Route kept", compact: true });
    } else {
      return;
    }
    if (!navMutedRef.current) speakCommuteAlert(commit.spoken, "traffic");
    if (routeNoticeTimerRef.current !== null) window.clearTimeout(routeNoticeTimerRef.current);
    routeNoticeTimerRef.current = window.setTimeout(() => setRouteNotice(null), ROUTE_NOTICE_MS);
  }, [liveDriveRaw, drivingCommitted]);
  useEffect(() => {
    if (!drivingCommitted) setRouteNotice(null);
    return () => {
      if (routeNoticeTimerRef.current !== null) window.clearTimeout(routeNoticeTimerRef.current);
    };
  }, [drivingCommitted]);
  // Mid-commute rescue advisor: a delay spike of 8+ minutes over the delay at
  // trip start asks Nalu AI to weigh alternate corridors and a Skyline hub.
  const fetchRescue = useServerFn(rescueAdvice);
  const rescueBaseline = useRef<number | null>(null);
  const rescueAsked = useRef(false);
  const [rescue, setRescue] = useState<{ headline: string; spoken: string } | null>(null);
  useEffect(() => {
    if (!drivingCommitted) {
      rescueBaseline.current = null;
      rescueAsked.current = false;
      setRescue(null);
      return;
    }
    if (!liveDrive || !liveRouteOrigin || driveTo.lat === null || driveTo.lon === null) return;
    if (rescueBaseline.current === null) {
      rescueBaseline.current = liveDrive.delayMinutes;
      return;
    }
    const spike = liveDrive.delayMinutes - rescueBaseline.current;
    if (spike < 8 || rescueAsked.current || !gate.allows("traffic_rescue_tips")) return;
    rescueAsked.current = true;
    void fetchRescue({
      data: {
        from: liveRouteOrigin,
        to: { lat: driveTo.lat, lon: driveTo.lon },
        currentMinutes: liveDrive.trafficMinutes,
        spikeMinutes: spike,
        currentRoads: liveDrive.corridorRoads.slice(0, 10).map((r) => r.slice(0, 40)),
      },
    })
      .then((result) => {
        if (!result.ok) return;
        setRescue(result.value);
        postCommuteNotification(result.value.headline, result.value.spoken, "nalu-rescue");
      })
      .catch(() => {});
  }, [liveDrive, drivingCommitted, liveRouteOrigin, driveTo.lat, driveTo.lon, fetchRescue]);
  useWakeLock(Boolean(commitment));
  useEffect(() => {
    track("app_opened");
  }, []);
  const [liveTick, setLiveTick] = useState(() => Date.now());
  useEffect(() => {
    if (!commitment) return;
    setLiveTick(Date.now());
    const timer = window.setInterval(() => setLiveTick(Date.now()), 10_000);
    return () => window.clearInterval(timer);
  }, [commitment]);
  const liveEta = useMemo(() => {
    if (!commitment) return null;
    // The trip is lined up with `now`, which ticks less often; around midnight
    // the two can sit on different days for a few seconds.
    const tickSeconds =
      honoluluSeconds(new Date(liveTick)) + 86400 * honoluluDaysBetween(now, new Date(liveTick));
    if (commitment.mode === "drive") {
      const basis = liveDrive ?? drive;
      if (!basis) return null;
      const elapsedMin = Math.max(0, (liveTick - basis.fetchedAt) / 60_000);
      const remainingMin = Math.max(1, Math.round(basis.trafficMinutes - elapsedMin));
      // Road arrival only, matching the hero clock; parking stays a side note.
      const access = {
        ...destinationAccess(driveTo, arrivingHome ? "home" : null),
        lowMin: 0,
        typicalMin: 0,
        highMin: 0,
      };
      const win = arrivalRange(
        tickSeconds,
        {
          low: Math.max(1, basis.lowMinutes - elapsedMin),
          expected: remainingMin,
          high: Math.max(remainingMin, basis.highMinutes - elapsedMin),
        },
        access,
      );
      return {
        remainingMin,
        arriveSeconds: tickSeconds + remainingMin * 60,
        meters: basis.meters as number | null,
        live: Boolean(liveDrive),
        // A range whose ends read the same minute adds nothing ("1:11 PM – 1:11 PM").
        range:
          clockFromSeconds(win.earliestSeconds) === clockFromSeconds(win.latestSeconds)
            ? null
            : `${clockFromSeconds(win.earliestSeconds)} – ${clockFromSeconds(win.latestSeconds)}`,
      };
    }
    if (!best?.arrive_seconds) return null;
    const remainingMin = Math.max(0, Math.round((best.arrive_seconds - tickSeconds) / 60));
    return {
      remainingMin,
      arriveSeconds: best.arrive_seconds,
      meters: null,
      live: true,
      range: null as string | null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commitment, liveDrive, drive, best, liveTick, now, arrivingHome, driveTo.lat, driveTo.lon]);

  // ---- Heading-up navigation & turn-by-turn voice -----------------------------
  const [navMuted, setNavMuted] = useState(false);
  const navMutedRef = useRef(false);
  useEffect(() => {
    navMutedRef.current = navMuted;
  }, [navMuted]);
  useEffect(() => {
    if (!commitment || navMuted) return;
    return keepNavigationAudioAlive();
  }, [commitment, navMuted]);
  useEffect(() => {
    if (rescue && !navMuted) speakCommuteAlert(rescue.spoken, "safety");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rescue]);
  const mapboxToken = import.meta.env["VITE_LOVABLE_CONNECTOR_MAPBOX_PUBLIC_TOKEN"] as
    string | undefined;
  const headingUpNav = Boolean(commitment && mapboxToken);
  // Full-screen navigation owns every gesture: stop the page behind it from scrolling.
  useEffect(() => {
    if (!headingUpNav) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [headingUpNav]);
  const navBasis = drivingCommitted ? (liveDrive ?? drive) : null;
  useEffect(() => {
    navBasisRef.current = navBasis ?? null;
    // The roads she has been routed along, newest first: geometry of her own road
    // for "stay on it" (never guessed from her heading).
    const path = navBasis?.path;
    if (path && path.length > 1 && roadHistoryRef.current[0] !== path)
      roadHistoryRef.current = [path, ...roadHistoryRef.current.filter((p) => p !== path)].slice(0, 4);
    if (!drivingCommitted) roadHistoryRef.current = [];
  }, [navBasis, drivingCommitted]);
  const navPath = navBasis?.path ?? [];
  const [navBearing, setNavBearing] = useState<number | null>(null);
  useEffect(() => {
    navBearingRef.current = navBearing;
  }, [navBearing]);
  useEffect(() => {
    riderAccuracyRef.current = riderAccuracy;
  }, [riderAccuracy]);
  useEffect(() => {
    tripStartedAtRef.current = drivingCommitted ? Date.now() : null;
  }, [drivingCommitted]);
  const lastNavPoint = useRef<Coords | null>(null);
  useEffect(() => {
    if (!drivingCommitted || !riderPoint) return;
    const routeBearing = routeBearingAt(navPath, riderPoint);
    setNavBearing((previous) =>
      smoothBearing(previous, {
        gpsHeading: riderHeading,
        speedMps: riderSpeed,
        from: lastNavPoint.current,
        to: riderPoint,
        routeBearing,
      }),
    );
    // Keep the anchor until the car has moved 8 m, so slow city driving still
    // yields a direction (positions a second apart can be closer than that).
    if (!lastNavPoint.current || metersBetween(lastNavPoint.current, riderPoint) >= 8)
      lastNavPoint.current = riderPoint;
  }, [riderPoint, riderHeading, riderSpeed, drivingCommitted, navPath]);
  const handleRouteStateChange = useCallback(
    (state: { offRoute: boolean; crossTrackM: number; headingDivergence: number | null }) => {
      if (!drivingCommitted || !riderPoint) return;
      if (!state.offRoute) {
        offRouteStreakRef.current = 0;
        offRouteSinceRef.current = null;
        if (rerouteTimerRef.current !== null) {
          window.clearTimeout(rerouteTimerRef.current);
          rerouteTimerRef.current = null;
          setRerouting(false);
        }
        return;
      }
      if (rerouting) return;
      offRouteStreakRef.current += 1;
      offRouteSinceRef.current ??= Date.now();
      // First seconds of a trip and poor GPS fixes can't prove we left the route.
      if (
        shouldSuppressReroute({
          tripStartedAt: tripStartedAtRef.current,
          now: Date.now(),
          accuracyM: riderAccuracyRef.current,
          crossTrackM: state.crossTrackM,
          offRouteStreak: offRouteStreakRef.current,
          offRouteSince: offRouteSinceRef.current,
        })
      )
        return;
      // 5 s cooldown after a route lands, so overpass GPS jitter can't loop.
      if (Date.now() - lastRouteAppliedAtRef.current < 5_000) return;
      if (Date.now() - lastRerouteAtRef.current < 5_000) return;
      if (rerouteTimerRef.current !== null) return;
      setRerouting(true);
      debugLog("off_route", {
        crossTrackM: state.crossTrackM,
        headingDivergence: state.headingDivergence,
        speedMps: riderSpeed,
      });
      rerouteTimerRef.current = window.setTimeout(() => {
        rerouteTimerRef.current = null;
        const latest = liveOriginRef.current;
        if (!latest) {
          setRerouting(false);
          return;
        }
        lastRerouteAtRef.current = Date.now();
        setLiveRouteOrigin(latest);
        setRerouteRequest({ point: latest, bearing: navBearing, nonce: Date.now() });
      }, 1_200);
    },
    [drivingCommitted, riderPoint, rerouting, navBearing, riderSpeed],
  );
  useEffect(
    () => () => {
      if (rerouteTimerRef.current !== null) window.clearTimeout(rerouteTimerRef.current);
    },
    [],
  );
  // Corridor pins: Skyline stations (from the feed) that the drive passes
  // within ~150 m, spaced apart so the map never gets cluttered.
  const corridorLandmarks = useMemo(() => {
    const route = (liveDrive ?? drive)?.path ?? [];
    if (route.length < 2 || railLine.length === 0) return [];
    const picked: Array<{ id: string; lat: number; lon: number; label: string }> = [];
    for (const station of railLine) {
      const pt = { lat: Number(station.stop_lat), lon: Number(station.stop_lon) };
      const near = route.some((p, i) => i % 3 === 0 && metersBetween(p, pt) < 150);
      if (!near) continue;
      if (picked.some((p) => metersBetween(p, pt) < 3000)) continue;
      picked.push({ id: station.stop_id, ...pt, label: station.stop_name ?? "" });
      if (picked.length === 4) break;
    }
    return picked;
  }, [liveDrive, drive, railLine]);

  const passedTurns = useRef(new Set<string>());
  const declineWatcher = useRef(new ExitDeclineWatcher());
  const lastMatchRef = useRef<RouteMatch | null>(null);
  const voiceGuide = useRef(new VoiceGuide());
  useEffect(() => {
    if (drivingCommitted) return;
    clearCommuteSpeech();
    passedTurns.current = new Set();
    voiceGuide.current = new VoiceGuide();
    lastNavPoint.current = null;
    commitMemoryRef.current = new CommitmentMemory();
    declineWatcher.current.reset();
    setNavBearing(null);
  }, [drivingCommitted]);
  const navMatchIndex = useRef<number | null>(null);
  const nextTurn = useMemo(() => {
    if (!navBasis || !riderPoint) return null;
    // Along-route progress, so a turn skipped at speed stops being "next".
    const match: RouteMatch | null = matchRoutePoint(
      riderPoint,
      navBasis.path ?? [],
      navMatchIndex.current,
      navBearingRef.current,
    );
    navMatchIndex.current = match ? match.segmentIndex : null;
    lastMatchRef.current = match;
    return nextManeuver(riderPoint, navBasis.maneuvers ?? [], passedTurns.current, {
      path: navBasis.path ?? [],
      match,
    });
  }, [navBasis, riderPoint]);
  useEffect(() => {
    // A reroute brings a new maneuver list: reset turn state so no new turn is skipped.
    if (voiceGuide.current.sync(navBasis?.maneuvers ?? [])) {
      passedTurns.current = new Set();
      navMatchIndex.current = null;
      declineWatcher.current.reset();
    }
  }, [navBasis]);
  // She drove past an exit or ramp and stayed on her road: don't wait for the
  // off-route check (a ramp runs beside the freeway for a long way). Switch to
  // a route that continues on her road and don't push that detour again.
  useEffect(() => {
    if (!drivingCommitted || !navBasis || !riderPoint || rerouting) return;
    const declined = declineWatcher.current.observe({
      maneuvers: navBasis.maneuvers ?? [],
      path: navBasis.path ?? [],
      match: lastMatchRef.current,
      rider: riderPoint,
      accuracyM: riderAccuracy,
      speedMps: riderSpeed,
      heading: riderHeading,
    });
    if (!declined) return;
    const latest = liveOriginRef.current;
    if (!latest || Date.now() - lastRerouteAtRef.current < 5_000) return;
    const list = navBasis.maneuvers ?? [];
    const index = list.findIndex((m) => m.lat === declined.lat && m.lon === declined.lon);
    const onRoad: string | null = index > 0 ? (list[index - 1]?.road ?? null) : null;
    const remainingMin = Math.max(
      1,
      Math.round(navBasis.trafficMinutes - (Date.now() - navBasis.fetchedAt) / 60_000),
    );
    debugLog("route_declined", {
      maneuver: declined.maneuver,
      road: declined.road,
      text: declined.instruction.slice(0, 80),
    });
    lastRerouteAtRef.current = Date.now();
    setRerouting(true);
    setLiveRouteOrigin(latest);
    setRerouteRequest({
      point: latest,
      bearing: navBearingRef.current,
      nonce: Date.now(),
      declined: { road: declined.road, onRoad, remainingMin },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextTurn]);
  useEffect(() => {
    if (!drivingCommitted || !nextTurn) return;
    // Record thresholds even while muted so unmuting never replays old turns.
    const phrase = voiceGuide.current.next(nextTurn, Date.now(), {
      speedMps: riderSpeed,
      rerouting,
      gpsAccuracyM: riderAccuracy,
      fixAgeMs:
        riderFixTimestamp.current === null
          ? null
          : Math.max(0, Date.now() - riderFixTimestamp.current),
    });
    if (phrase)
      debugLog("voice", {
        distanceM: nextTurn.distanceM,
        muted: navMuted,
        maneuver: nextTurn.maneuver.maneuver,
        road: nextTurn.maneuver.road,
        tier: voiceGuide.current.lastTier,
        speedMps: riderSpeed,
        // What was said (street/exit wording only), to diagnose a wrong prompt later.
        text: phrase.slice(0, 100),
      });
    if (phrase && !navMuted) speakCommuteAlert(phrase, "maneuver");
  }, [nextTurn, drivingCommitted, navMuted, riderSpeed, riderAccuracy, rerouting]);

  // Accident / closure alerts while driving: what and where, once per incident,
  // plus a HUD notice. Plus feature, like the other live traffic updates.
  const incidentMemory = useRef(newIncidentAlertMemory());
  const [incidentNotice, setIncidentNotice] = useState<{ text: string; label: string } | null>(
    null,
  );
  const incidentAlertsAllowed = gate.allows("traffic_rescue_tips");
  useEffect(() => {
    if (!drivingCommitted) {
      incidentMemory.current = newIncidentAlertMemory();
      setIncidentNotice(null);
      return;
    }
    if (!navBasis || navBasis.trafficBasis !== "live" || !incidentAlertsAllowed) {
      setIncidentNotice(null);
      return;
    }
    const plan = planIncidentAlerts(
      {
        incidents: navBasis.incidents ?? [],
        nearby: navBasis.nearbyIncidents ?? [],
        path: navBasis.path ?? [],
        rider: riderPoint,
      },
      incidentMemory.current,
    );
    setIncidentNotice(plan.hud ? { text: plan.hud.text, label: plan.hud.label } : null);
    for (const alert of plan.speak) {
      debugLog("incident_alert", { key: alert.key, category: alert.incident.category });
      if (alertPrefs.sound && !navMuted) {
        playChime();
        speakCommuteAlert(alert.text, "traffic");
      }
      if (alertPrefs.haptics) navigator.vibrate?.([180, 100, 180]);
      postCommuteNotification("Traffic alert ahead", alert.text, `nalu-incident-${alert.key}`);
    }
  }, [drivingCommitted, navBasis, riderPoint, incidentAlertsAllowed, alertPrefs.sound, alertPrefs.haptics, navMuted]);

  const previousTraffic = useRef<TrafficAlertSnapshot | null>(null);
  const trafficAlertBaseline = useRef<TrafficAlertSnapshot | null>(null);
  const trafficSourceKey = useRef<string | null>(null);
  useEffect(() => {
    if (!drivingCommitted || !drive || drive.trafficBasis !== "live") {
      previousTraffic.current = null;
      trafficAlertBaseline.current = null;
      trafficSourceKey.current = null;
      return;
    }
    // A different provider (or a delay measured against no usual time) is a different
    // yardstick: start a fresh comparison instead of announcing the switch as a delay or incident.
    const sourceKey = `${drive.provider ?? "tomtom"}|${drive.typicalChecked !== false}|${drive.incidentsAvailable !== false}`;
    if (trafficSourceKey.current !== sourceKey) {
      trafficSourceKey.current = sourceKey;
      previousTraffic.current = null;
      trafficAlertBaseline.current = null;
    }
    const trafficKey = (incident: (typeof drive.incidents)[number]) =>
      `${incident.description.trim().toLowerCase()}|${incident.road?.trim().toLowerCase() ?? ""}`;
    const priorKeys = new Set(previousTraffic.current?.incidentKeys ?? []);
    const current: TrafficAlertSnapshot = {
      delayMinutes: drive.delayMinutes,
      incidentKeys: drive.incidents.map(trafficKey),
    };
    const change = detectTrafficAlert(
      previousTraffic.current,
      current,
      trafficAlertBaseline.current,
    );
    if (!trafficAlertBaseline.current) trafficAlertBaseline.current = current;
    previousTraffic.current = current;
    if (!change) return;
    // Acknowledging this alert starts a new comparison window, preventing the
    // same cumulative increase from being announced at every refresh.
    trafficAlertBaseline.current = current;

    // Live traffic updates while driving are part of Plus.
    if (!gate.allows("traffic_rescue_tips")) return;
    // A new accident or closure is announced with what and where by the
    // incident alert above; don't also say the generic "reported incident".
    if (change.kind === "incident") {
      const fresh = drive.incidents.filter((incident) => !priorKeys.has(trafficKey(incident)));
      // Same list the detailed alert uses (navBasis + nearby), so the rider never gets neither.
      if (
        navBasis &&
        detailedAlertCovers(fresh, {
          incidents: navBasis.incidents ?? [],
          nearby: navBasis.nearbyIncidents ?? [],
          path: navBasis.path ?? [],
        })
      )
        return;
    }
    const corridor =
      drive.corridorLabel?.replace(/^Via\s+/i, "") || drive.incidents[0]?.road || "your route";
    const message =
      change.kind === "delay"
        ? `Traffic update: delay increased on ${corridor} by ${change.increaseMinutes} minutes.`
        : `Traffic alert: reported incident on ${corridor}.`;
    if (alertPrefs.sound) {
      playChime();
      speakCommuteAlert(message, "traffic");
    }
    if (alertPrefs.haptics) navigator.vibrate?.([180, 100, 180]);
    postCommuteNotification(
      change.kind === "delay"
        ? `Traffic Alert: +${change.increaseMinutes}m delay on ${corridor}`
        : `Traffic Alert on ${corridor}`,
      change.kind === "delay"
        ? "Live delay increased on your route."
        : "A new incident was reported on your route.",
      `nalu-drive-${change.kind}-${drive.fetchedAt}`,
    );
  }, [drivingCommitted, drive, navBasis, alertPrefs.haptics, alertPrefs.sound]);

  // ---- "Arrive by" planning -------------------------------------------------
  // Work backwards from the target time to the latest honest departure for each
  // mode, using the same TomTom drive time and GTFS itineraries as Leave now.
  const arriveByActive = planMode === "arrive-by" && arriveByTarget !== null;
  const arriveByPassed = arriveByActive && arriveByTarget < nowSeconds;
  const transitPick = useMemo(() => {
    if (arriveByTarget === null) return null;
    // Prefer trips without transfers that aren't worth it; fall back to them
    // only when nothing else makes the arrival time.
    const preferred = latestTransitArrival(
      options.filter((option) => !option.extraTransfers),
      arriveByTarget,
    );
    return preferred.feasible ? preferred : latestTransitArrival(options, arriveByTarget);
  }, [options, arriveByTarget]);
  const gtfsExpiry = useDataExpiry();
  const driveAccess = destinationAccess(driveTo, arrivingHome ? "home" : null, now);
  const futureCandidateSeconds =
    arriveByActive && settledTrafficTarget === arriveByTarget && drive
      ? arriveByTarget - (drive.highMinutes + driveAccess.highMin) * 60
      : null;
  const futureDepartureIso =
    futureCandidateSeconds !== null && !arriveByPassed && futureCandidateSeconds > nowSeconds
      ? honoluluSecondsToIso(futureCandidateSeconds, now)
      : null;
  const { data: futureDriveResult } = useQuery({
    queryKey: [
      "drive-future",
      driveFrom.lat,
      driveFrom.lon,
      driveTo.lat,
      driveTo.lon,
      futureDepartureIso,
      drive?.fetchedAt,
    ],
    enabled: Boolean(futureDepartureIso && driveAvailable && configured),
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async ({ signal }) => {
      // Query keys can change again during a refresh. Serialize even those
      // requests and cancel a waiting lookup when its old target is discarded.
      while (true) {
        if (signal.aborted) throw new Error("Future traffic lookup canceled");
        const currentTime = Date.now();
        if (futureTrafficWindow.current.tryAcquire(currentTime)) break;
        await new Promise<void>((resolve, reject) => {
          const cancel = () => {
            window.clearTimeout(timer);
            reject(new Error("Future traffic lookup canceled"));
          };
          const timer = window.setTimeout(() => {
            signal.removeEventListener("abort", cancel);
            resolve();
          }, futureTrafficWindow.current.remainingMs(currentTime));
          signal.addEventListener("abort", cancel, { once: true });
        });
      }
      if (signal.aborted) throw new Error("Future traffic lookup canceled");
      return solveFutureDrive({
        targetSeconds: arriveByTarget as number,
        nowSeconds,
        initial: drive as DriveTime,
        access: driveAccess,
        fetchAt: (departureSeconds) => {
          if (signal.aborted) throw new Error("Future traffic lookup canceled");
          return fetchDriveTime({
            data: {
              fromLat: driveFrom.lat as number,
              fromLon: driveFrom.lon as number,
              toLat: driveTo.lat as number,
              toLon: driveTo.lon as number,
              departureTime: honoluluSecondsToIso(departureSeconds, now),
            },
          });
        },
      });
    },
  });
  const futureDrive = futureDriveResult?.iterations ? futureDriveResult.sample : null;
  const arriveByDrive = futureDrive ?? drive;
  // Be honest about where a drive time comes from: measured now, or projected
  // for a later departure, and by which provider. Mapbox's source line lives in
  // the one provider note (driveSourceNote), so this label then names only the basis.
  const labelProvider = (futureDrive ?? drive)?.provider === "mapbox" ? "Mapbox" : "TomTom";
  const driveBasisLabel =
    futureDrive?.trafficBasis === "future-estimate"
      ? `Drive time: ${labelProvider} estimate for a ${clockFromSeconds(futureDriveResult?.candidateSeconds ?? nowSeconds)} departure${futureDriveResult?.converged ? "" : " (approximate)"}`
      : arriveByActive && drive
        ? `Drive time: current ${labelProvider} traffic used as a fallback; future conditions may differ`
        : drive?.trafficBasis === "live"
          ? drive.provider === "mapbox"
            ? ""
            : "Drive time: TomTom live traffic"
          : `Drive time: ${labelProvider}`;

  const drivePlan = useMemo(
    () =>
      arriveByTarget === null || !arriveByDrive || !driveAvailable
        ? null
        : planDriveArrivalWithRange(arriveByTarget, arriveByDrive, driveAccess, nowSeconds, {
            estimated: Boolean(futureDrive),
            converged: futureDriveResult?.converged,
            iterations: futureDriveResult?.iterations,
            futureFailed: futureDriveResult?.futureFailed,
          }),
    [
      arriveByTarget,
      arriveByDrive,
      driveAvailable,
      driveAccess,
      nowSeconds,
      futureDrive,
      futureDriveResult,
    ],
  );
  const arrivalDriveEstimate = driveEstimate({
    drive: arriveByDrive ?? null,
    access: driveAccess,
    nowSeconds,
    nowMs: now.getTime(),
    leaveAtSeconds: drivePlan?.leaveBySeconds ?? nowSeconds,
    carAvailable: driveAvailable,
    failed: driveFailed,
    targetArrivalSeconds: arriveByTarget,
    ...(arriveByActive &&
    (!futureDrive || !futureDriveResult?.converged || futureDriveResult.futureFailed)
      ? { qualityOverride: "limited" as const }
      : {}),
  });
  const arrivalTransitEstimate = transitEstimate({
    option: transitPick?.option ?? null,
    nowSeconds,
    nowMs: now.getTime(),
    scheduleFetchedAt: optionsFetchedAt || null,
    failed: optionsFailed,
    targetArrivalSeconds: arriveByTarget,
    feedExpired: gtfsExpiry !== null && gtfsExpiry.daysRemaining < 0,
    liveBusFetchedAt: confirmedBusArrival ? (liveBus?.fetchedAt ?? null) : null,
  });
  const arriveByComparison =
    arriveByTarget === null
      ? null
      : decideArrival(arrivalDriveEstimate, arrivalTransitEstimate, arriveByTarget);

  // In arrive-by mode the itinerary shown is the latest one that still makes it,
  // unless the rider tapped a way to travel (that card keeps its own trip).
  const arriveByLeaveBy =
    arriveByActive && transitPick?.option ? optionIdentity(transitPick.option) : null;
  useEffect(() => {
    if (arriveByLeaveBy !== null && chosenCard === null) setSelectedDeparture(arriveByLeaveBy);
  }, [arriveByLeaveBy, chosenCard]);

  // A saved place with a typical arrival time pre-fills the target once.
  const activeSavedPlace = useMemo(() => {
    if (setup.destLat === null || setup.destLon === null) return null;
    return (
      savedPlaces.find(
        (place) =>
          distanceM(place, { lat: setup.destLat as number, lon: setup.destLon as number }) < 120,
      ) ?? null
    );
  }, [savedPlaces, setup.destLat, setup.destLon]);
  const typicalArrival = arrivingHome ? null : (activeSavedPlace?.typicalArrivalSeconds ?? null);
  useEffect(() => {
    if (!hydrated || arriveByInput || typicalArrival === null) return;
    chooseArriveBy(clockInputValue(typicalArrival));
  }, [hydrated, arriveByInput, typicalArrival]);

  // The Browse traffic card follows the rider's own route (both ways) once a
  // trip is set; the Kapolei <-> downtown corridor is only the starting default.
  const riderRoute =
    configured &&
    setup.homeLat !== null &&
    setup.homeLon !== null &&
    setup.destLat !== null &&
    setup.destLon !== null
      ? {
          a: { lat: setup.homeLat, lon: setup.homeLon },
          b: { lat: setup.destLat, lon: setup.destLon },
        }
      : null;
  const sameAsDriveRow =
    riderRoute !== null &&
    riderRoute.a.lat === driveFrom.lat &&
    riderRoute.a.lon === driveFrom.lon &&
    riderRoute.b.lat === driveTo.lat &&
    riderRoute.b.lon === driveTo.lon;
  const forwardTrip = riderRoute ?? { a: KAPOLEI_POINT, b: DOWNTOWN_POINT };
  const returnTrip = riderRoute ? { a: riderRoute.b, b: riderRoute.a } : { a: DOWNTOWN_POINT, b: KAPOLEI_POINT };
  const {
    data: eastboundTraffic,
    isLoading: eastboundTrafficLoading,
    isError: eastboundTrafficFailed,
    refetch: refetchEastboundTraffic,
  } = useQuery({
    // The rider's own way there shares the Drive row's query (same key, same
    // data) whenever it is the same drive; otherwise it is a Browse-only check.
    queryKey: riderRoute
      ? ["drive", forwardTrip.a.lat, forwardTrip.a.lon, forwardTrip.b.lat, forwardTrip.b.lon]
      : ["browse-h1", "eastbound"],
    enabled: hydrated && (browseActive || sameAsDriveRow),
    staleTime: 5 * 60_000,
    refetchInterval: riderRoute ? (browseActive ? 5 * 60_000 : false) : 5 * 60_000,
    retry: 1,
    queryFn: () =>
      fetchDriveTime({
        data: {
          fromLat: forwardTrip.a.lat,
          fromLon: forwardTrip.a.lon,
          toLat: forwardTrip.b.lat,
          toLon: forwardTrip.b.lon,
          forceRefresh: takeForcedTrafficRefresh(),
        },
      }),
  });

  const {
    data: westboundTraffic,
    isLoading: westboundTrafficLoading,
    isError: westboundTrafficFailed,
    refetch: refetchWestboundTraffic,
  } = useQuery({
    queryKey: ["browse-h1", "westbound", returnTrip.a.lat, returnTrip.a.lon, returnTrip.b.lat, returnTrip.b.lon],
    // Only while Browse is open, and no polling: the other way is context.
    enabled: hydrated && browseActive,
    staleTime: 15 * 60_000,
    retry: 1,
    queryFn: () =>
      fetchDriveTime({
        data: {
          fromLat: returnTrip.a.lat,
          fromLon: returnTrip.a.lon,
          toLat: returnTrip.b.lat,
          toLon: returnTrip.b.lon,
          forceRefresh: takeForcedTrafficRefresh(),
        },
      }),
  });

  // Real service hours for the rail station, used when nothing is reachable.
  // Hours at the station the rider boards, whichever way the trip goes.
  const railHoursStopId = reverseTrip
    ? (nearestRailStation(tripDirection.from, browseStations)?.stop_id ?? null)
    : setup.homeStopId;
  const { data: railHours = [] } = useQuery({
    queryKey: ["service-hours", railHoursStopId],
    // Service hours are independent of trip-planning results. Fetch them immediately
    // so Nalu can explain a closed rail service window instead of waiting on a
    // timetable query that can never return an option after service has ended.
    enabled: hydrated && Boolean(railHoursStopId),
    staleTime: 12 * 60 * 60_000,
    queryFn: async () => {
      const { data, error } = await plannerRpc("service_hours", {
        p_stop_id: railHoursStopId as string,
        p_route_type: 1,
      });
      if (error) throw error;
      return data ?? [];
    },
  });

  const todayHours = railHours.find((row) => row.dow === honoluluIsoDow(now));
  const railServiceClosed = Boolean(
    todayHours &&
    (nowSeconds >= Number(todayHours.last_seconds) ||
      nowSeconds < Number(todayHours.first_seconds)),
  );
  const railClosedForEvening = Boolean(todayHours && nowSeconds >= Number(todayHours.last_seconds));
  const railNotRunningYet = Boolean(todayHours && nowSeconds < Number(todayHours.first_seconds));
  // Rail total carries a safety buffer, and a range for transfers that slip.
  const driveTripEstimate = driveEstimate({
    drive: drive ?? null,
    access: driveAccess,
    nowSeconds,
    nowMs: now.getTime(),
    carAvailable: driveAvailable,
    failed: driveFailed,
    majorIncident: Boolean(drive?.incidents[0]),
  });
  // The drive time riders see is the live road time, the same number the
  // verdict uses. Parking and the walk in are not estimated.
  const driveDoorToDoorMinutes =
    driveTripEstimate.doorToDoorMinutes ?? driveTripEstimate.expectedDurationMinutes;
  const transitTripEstimate = transitEstimate({
    option: best ?? null,
    nowSeconds,
    nowMs: now.getTime(),
    scheduleFetchedAt: optionsFetchedAt || null,
    failed: optionsFailed,
    feedExpired: gtfsExpiry !== null && gtfsExpiry.daysRemaining < 0,
    liveBusFetchedAt: confirmedBusArrival ? (liveBus?.fetchedAt ?? null) : null,
  });
  const transitMinutes = transitTripEstimate.expectedDurationMinutes;
  const transitRange =
    transitTripEstimate.availability === "available"
      ? {
          low: Math.round(((transitTripEstimate.earliestArrival as number) - nowSeconds) / 60),
          high: Math.round(((transitTripEstimate.latestArrival as number) - nowSeconds) / 60),
        }
      : null;
  const itineraryRange =
    arriveByActive && best
      ? {
          low: best.total_minutes,
          high: best.total_minutes,
        }
      : transitRange;
  const driveArrival = drive
    ? arrivalRange(
        nowSeconds,
        { low: drive.lowMinutes, expected: drive.trafficMinutes, high: drive.highMinutes },
        driveAccess,
      )
    : null;
  // Nalu doesn't estimate parking; it only says so.
  const driveBufferNote = "Live driving time (parking not included)";
  const driveWindow = driveArrival
    ? `${clockFromSeconds(driveArrival.earliestSeconds)} – ${clockFromSeconds(driveArrival.latestSeconds)}`
    : null;
  const driveRange =
    driveTripEstimate.availability === "available"
      ? {
          low: Math.round(((driveTripEstimate.earliestArrival as number) - nowSeconds) / 60),
          high: Math.round(((driveTripEstimate.latestArrival as number) - nowSeconds) / 60),
        }
      : null;
  const transitWindow =
    best &&
    transitTripEstimate.earliestArrival !== null &&
    transitTripEstimate.latestArrival !== null
      ? transitTripEstimate.earliestArrival === transitTripEstimate.latestArrival
        ? `${clockFromSeconds(transitTripEstimate.latestArrival)} (scheduled)`
        : `${clockFromSeconds(transitTripEstimate.earliestArrival)} – ${clockFromSeconds(transitTripEstimate.latestArrival)}`
      : null;
  const leaveIn = best ? Math.round((best.leave_by_seconds - nowSeconds) / 60) : null;
  const decisionKey = `${planMode}:${inbound}:${setup.homeLat}:${setup.homeLon}:${setup.destLat}:${setup.destLon}`;
  const previousVerdict =
    decisionHistoryRef.current?.key === decisionKey && decisionHistoryRef.current.state !== "same"
      ? decisionHistoryRef.current.state
      : null;
  const previousDecisionSnapshot =
    decisionHistoryRef.current?.key === decisionKey ? decisionHistoryRef.current.snapshot : null;
  // ---- Outdoor conditions --------------------------------------------------
  // Every moment of this trip spent outside: where it happens, when, how long.
  // Memoized so trip memos below don't recompute on every render.
  const homePoint = useMemo(
    () =>
      setup.homeLat !== null && setup.homeLon !== null
        ? { lat: setup.homeLat, lon: setup.homeLon }
        : null,
    [setup.homeLat, setup.homeLon],
  );
  const destPoint = useMemo(
    () =>
      setup.destLat !== null && setup.destLon !== null
        ? { lat: setup.destLat, lon: setup.destLon }
        : null,
    [setup.destLat, setup.destLon],
  );

  const centralTrip = useMemo(() => {
    // Follow the actual direction of travel (Work -> Home on the way back).
    const { from, to } = tripDirection;
    if (from.lat == null || from.lon == null || to.lat == null || to.lon == null) return null;

    const origin = { latitude: from.lat, longitude: from.lon };
    const destination = { latitude: to.lat, longitude: to.lon };
    const constraint =
      arriveByTarget !== null
        ? { type: "arrive-by" as const, timestamp: arriveByTarget }
        : { type: "now" as const };

    return createCanonicalTrip({
      origin,
      destination,
      constraint,
      requestedAt: nowSeconds,
      selectedRouteId: null,
      routes: [driveTripEstimate, transitTripEstimate].map((estimate) => ({
        id: `${estimate.mode}-route`,
        mode: estimate.mode,
        segments: [
          {
            id: `${estimate.mode}-estimate`,
            mode: estimate.mode,
            origin,
            destination,
            departureTime: estimate.leaveTime,
            arrivalTime: estimate.arrivalTime,
            durationMinutes: estimate.expectedDurationMinutes,
            distanceMeters: null,
            routeGeometry: [],
            source: estimate.source.name,
            observedAt:
              estimate.source.fetchedAt === null ? null : estimate.source.fetchedAt / 1000,
            quality:
              estimate.source.quality === "good"
                ? "current"
                : estimate.source.quality === "limited"
                  ? "limited"
                  : estimate.source.quality === "stale"
                    ? "stale"
                    : "unavailable",
            notes: [],
          },
        ],
        departureTime: estimate.leaveTime,
        arrivalTime: estimate.arrivalTime,
        durationMinutes: estimate.expectedDurationMinutes,
        transferCount: estimate.transferMinutes > 0 ? 1 : 0,
        walkingMinutes: estimate.walkingMinutes,
        source: estimate.source.name,
      })),
    });
  }, [
    tripDirection.from.lat,
    tripDirection.from.lon,
    tripDirection.to.lat,
    tripDirection.to.lon,
    arriveByTarget,
    nowSeconds,
    driveTripEstimate,
    transitTripEstimate,
  ]);

  const centralVerdict = useMemo(
    () =>
      centralTrip === null
        ? null
        : createNaluVerdict({
            trip: centralTrip,
            estimates: [driveTripEstimate, transitTripEstimate].map((estimate) => ({
              mode: estimate.mode === "drive" ? "drive" : "transit",
              transitMode: estimate.transitMode,
              label: estimate.transitLabel,
              availability: estimate.availability,
              quality: estimate.source.quality === "good" ? "good" : estimate.source.quality,
              expectedMinutes: estimate.doorToDoorMinutes ?? estimate.expectedDurationMinutes,
              leaveTime: estimate.leaveTime,
              arrivalTime: estimate.arrivalTime,
              earliestArrival: estimate.earliestArrival,
              latestArrival: estimate.latestArrival,
              uncertaintyMinutes: estimate.uncertaintyMinutes,
              trafficDelayMinutes: estimate.trafficDelayMinutes,
              majorIncident: estimate.majorIncident,
              eligible: estimate.mode === "drive" ? driveAvailable : undefined,
              railWaitMinutes: estimate.railWaitMinutes,
              busWaitMinutes: estimate.busWaitMinutes,
              transferMinutes: estimate.transferMinutes,
              tightestConnectionMinutes: estimate.tightestConnectionMinutes ?? null,
            })),
            previousMode: previousVerdict,
            tossUpMinutes: TOSS_UP_MIN,
          }),
    [centralTrip, driveTripEstimate, transitTripEstimate, previousVerdict, driveAvailable],
  );

  const activeDecision =
    arriveByActive && arriveByComparison
      ? arriveByComparison
      : centralVerdict
        ? {
            state: centralVerdict.decisionState as DecisionState,
            confidence:
              centralVerdict.confidence === "medium"
                ? "moderate"
                : (centralVerdict.confidence ?? "low"),
            differenceMinutes: verdictMarginMinutes(
              centralVerdict.decisionState as DecisionState,
              driveTripEstimate.doorToDoorMinutes ?? driveTripEstimate.expectedDurationMinutes,
              transitTripEstimate.expectedDurationMinutes,
            ),
            primary: {
              kind:
                (centralVerdict.reasons[0]
                  ?.evidence?.[0] as import("@/lib/intelligence/drive-transit-decision").EvidenceKind) ??
                "data_quality",
              text: centralVerdict.reasons[0]?.text ?? "Nalu could not establish a clear advantage",
            },
            supporting: centralVerdict.reasons[1]
              ? {
                  kind:
                    (centralVerdict.reasons[1]
                      .evidence?.[0] as import("@/lib/intelligence/drive-transit-decision").EvidenceKind) ??
                    "data_quality",
                  text: centralVerdict.reasons[1].text,
                }
              : null,
          }
        : {
            state: "uncertain" as DecisionState,
            confidence: "low",
            differenceMinutes: null,
            primary: {
              kind: "data_quality",
              text: "Nalu is waiting for enough route information",
            },
            supporting: null,
          };

  const moments = useMemo<OutdoorMoment[]>(() => {
    if (!best) return [];
    const originPoint = reverseTrip ? destPoint : homePoint;
    const arrivalPoint = reverseTrip ? homePoint : destPoint;
    const railLegHere = best.legs.find((leg) => leg.kind === "rail") ?? null;
    const boardStation = stationPoint(railLegHere?.from, railLegHere?.from_stop_id);
    const transferStation = stationPoint(railLegHere?.to, railLegHere?.to_stop_id);
    const list: OutdoorMoment[] = [];

    best.legs.forEach((leg, legIndex) => {
      const previous = best.legs[legIndex - 1];
      const start = previous?.arrive_seconds ?? best.leave_by_seconds;
      const waitMinutes = Math.max(0, Math.round(((leg.depart_seconds ?? start) - start) / 60));
      const offset = Math.max(0, Math.round(((leg.depart_seconds ?? start) - nowSeconds) / 60));

      if (leg.kind === "access" && leg.mode === "bus" && originPoint) {
        list.push({
          id: `wait-feeder-${legIndex}`,
          legIndex,
          kind: "wait-feeder",
          ...originPoint,
          offsetMinutes: offset,
          outdoorMinutes: waitMinutes,
        });
        return;
      }
      if (leg.kind === "access" && leg.mode === "drive" && boardStation) {
        list.push({
          id: `drive-station-${legIndex}`,
          legIndex,
          kind: "drive-station",
          ...boardStation,
          offsetMinutes: Math.max(0, Math.round(((leg.arrive_seconds ?? start) - nowSeconds) / 60)),
          outdoorMinutes: 0,
          label: titleCase(leg.to) || stationLabel(setup.homeStopName),
        });
        return;
      }
      if (leg.kind === "rail" && boardStation) {
        list.push({
          id: `platform-${legIndex}`,
          legIndex,
          kind: "platform",
          ...boardStation,
          offsetMinutes: offset,
          outdoorMinutes: waitMinutes,
        });
        return;
      }
      if (leg.mode === "walk" && leg.kind === "connect" && transferStation) {
        list.push({
          id: `transfer-walk-${legIndex}`,
          legIndex,
          kind: "transfer-walk",
          ...transferStation,
          offsetMinutes: offset,
          outdoorMinutes: leg.minutes ?? 0,
          minutes: leg.minutes ?? 0,
        });
        return;
      }
      if (leg.mode === "bus" && leg.kind !== "access") {
        const point = transferStation ?? originPoint;
        if (!point) return;
        list.push({
          id: `wait-connect-${legIndex}`,
          legIndex,
          kind: "wait-connect",
          ...point,
          offsetMinutes: offset,
          outdoorMinutes: waitMinutes,
          label: leg.route_short ?? null,
        });
        return;
      }
      if (leg.mode === "walk" && leg.kind === "egress" && arrivalPoint) {
        list.push({
          id: `final-walk-${legIndex}`,
          legIndex,
          kind: "final-walk",
          ...arrivalPoint,
          offsetMinutes: offset,
          outdoorMinutes: leg.minutes ?? 0,
          minutes: leg.minutes ?? 0,
        });
      }
    });

    // The drive itself: the corridor between the two ends of the trip.
    if (originPoint && arrivalPoint) {
      list.push({
        id: "drive-route",
        legIndex: -2,
        kind: "drive-route",
        lat: (originPoint.lat + arrivalPoint.lat) / 2,
        lon: (originPoint.lon + arrivalPoint.lon) / 2,
        offsetMinutes: 0,
        outdoorMinutes: 0,
      });
    }
    return list;
  }, [best, reverseTrip, homePoint, destPoint, nowSeconds, stationPoint, setup.homeStopName]);

  const fetchWeather = useServerFn(outdoorConditions);
  // Runs alongside the plan, never in front of it: the trip renders regardless.
  const { data: weather } = useQuery({
    queryKey: [
      "weather",
      moments.map(
        (moment) =>
          `${moment.id}:${moment.lat.toFixed(2)},${moment.lon.toFixed(2)}:${moment.offsetMinutes}`,
      ),
    ],
    enabled: moments.length > 0,
    staleTime: 20 * 60_000,
    refetchInterval: 20 * 60_000,
    retry: false,
    queryFn: () => {
      const longest = moments
        .filter((moment) => moment.outdoorMinutes > 5)
        .sort((a, b) => b.outdoorMinutes - a.outdoorMinutes)[0];
      return fetchWeather({
        data: {
          points: moments.map((moment) => ({
            id: moment.id,
            lat: moment.lat,
            lon: moment.lon,
            offsetMinutes: moment.offsetMinutes,
          })),
          airLat: longest?.lat ?? null,
          airLon: longest?.lon ?? null,
        },
      });
    },
  });

  // One line per condition, hung on the leg it belongs to.
  const weatherLines = useMemo(() => {
    const byLeg = new Map<number, WeatherLine[]>();
    if (!weather) return byLeg;
    const readings = new Map(weather.moments.map((moment) => [moment.id, moment]));
    // Air quality is said once, on the longest stretch spent outside.
    const airMoment = moments
      .filter((moment) => moment.outdoorMinutes > 5)
      .sort((a, b) => b.outdoorMinutes - a.outdoorMinutes)[0];

    // Heat and humidity barely change across one trip: say each reading once,
    // on the first stretch outside, instead of on every leg.
    const heatSaid = new Set<string>();
    for (const moment of moments) {
      const reading = readings.get(moment.id);
      if (!reading) continue;
      const lines: WeatherLine[] = [];
      const rain = rainLine(moment, reading);
      if (rain) lines.push({ text: rain, tone: "rain", source: "NWS" });
      const heat = heatLine(moment, reading);
      const heatKey = heat?.text.replace(/^[^·]*·\s*/, "");
      if (heat && heatKey && !heatSaid.has(heatKey)) {
        heatSaid.add(heatKey);
        lines.push(heat);
      }
      if (airMoment && moment.id === airMoment.id) {
        const air = airLine(weather.air?.category ?? 0);
        if (air) lines.push(air);
      }
      if (!lines.length) continue;
      byLeg.set(moment.legIndex, [...(byLeg.get(moment.legIndex) ?? []), ...lines]);
    }
    return byLeg;
  }, [weather, moments]);

  const driveWeatherLines = weatherLines.get(-2) ?? [];

  // Soft rain on the backdrop only while the real forecast puts showers near this trip
  // (the same NWS lines the legs show). CSS draws it from this attribute; none under
  // reduced motion.
  const showersNearTrip =
    configured && !commitment && [...weatherLines.values()].some((l) => l.some((x) => x.tone === "rain"));
  useEffect(() => {
    if (!showersNearTrip) return;
    document.documentElement.setAttribute("data-rain", "true");
    return () => document.documentElement.removeAttribute("data-rain");
  }, [showersNearTrip]);

  // Canonical decision state is Drive vs Transit. The UI still uses "rail"
  // as its transit-view key for compatibility with the existing transit panels;
  // this adapter keeps that legacy UI vocabulary out of the decision engine.
  const canonicalVerdict =
    commitment?.mode === "transit"
      ? "transit"
      : (commitment?.mode ??
        (optionsLoading || driveLoading ? "uncertain" : (activeDecision?.state ?? "uncertain")));
  const verdict: UiDecisionState = canonicalVerdict as UiDecisionState;
  // The picker's earlier answer shows only for its own pair, only while this app's own check is
  // still running, and never past 15 minutes. The app's verdict always replaces it.
  const previewIsThisTrip =
    pickerPreview !== null &&
    tripDirection.from.lat !== null &&
    tripDirection.from.lon !== null &&
    tripDirection.to.lat !== null &&
    tripDirection.to.lon !== null &&
    samePickerPoint(pickerPreview.from, {
      lat: tripDirection.from.lat,
      lon: tripDirection.from.lon,
    }) &&
    samePickerPoint(pickerPreview.to, { lat: tripDirection.to.lat, lon: tripDirection.to.lon });
  const appChecking = optionsLoading || driveLoading;
  const pickerPreviewShown = showPickerPreview({
    sample: pickerPreview?.sample ?? null,
    samePair: previewIsThisTrip && configured,
    arriveBy: planMode === "arrive-by" || arriveByActive,
    underWay: Boolean(commitment),
    appChecking,
    nowMs: now.getTime(),
  });
  // The 15-minute cutoff holds even if the app's check is still running: drop it on time.
  useEffect(() => {
    if (!pickerPreview) return;
    const left = pickerPreview.sample.checkedAt + LIVE_SAMPLE_SHOW_MS - Date.now();
    const timer = window.setTimeout(() => setPickerPreview(null), Math.max(0, left));
    return () => window.clearTimeout(timer);
  }, [pickerPreview]);
  useEffect(() => {
    // Once the app's own check for this trip has answered, the earlier answer is forgotten.
    if (pickerPreview && configured && previewIsThisTrip && !appChecking) setPickerPreview(null);
  }, [pickerPreview, configured, previewIsThisTrip, appChecking]);
  useFunnelTrip(
    tripDirection.to.lat !== null && tripDirection.to.lon !== null
      ? `${tripDirection.to.lat},${tripDirection.to.lon}`
      : null,
    optionsLoading || driveLoading,
    verdict !== "uncertain",
  );

  useEffect(() => {
    setChosenCard(null);
  }, [tripDirection.to.lat, tripDirection.to.lon, inbound]);

  // Drive / Skyline / Bus, side by side inside the verdict card. Both
  // transit choices come from the planner's own ordered list; tapping one
  // selects that trip. Leaving now, every row counts from now to arrival (drive
  // door to door), the same numbers the headline compares; for Arrive By each
  // row shows its trip length and when to leave.
  const choiceKeyFor = (option: Option | null | undefined): TripChoiceKey =>
    option && usesSkyline(option) ? "skyline" : "bus";
  // While Nalu is still deciding, no row is marked (unless the rider tapped one).
  const choicesPending = !commitment && chosenCard === null && (optionsLoading || driveLoading);
  const selectedChoice: TripChoiceKey | null = choicesPending
    ? null
    : selectedMode === "drive"
      ? "drive"
      : choiceKeyFor(best);
  // Nalu's pick is its own answer, so it doesn't move when a rider taps a row.
  const computedPick: TripChoiceKey | null =
    verdict === "drive" ? "drive" : verdict === "transit" ? choiceKeyFor(best) : null;
  // Local-only moments of warmth: a shaka after 5 mornings in a row, a quick wave of the
  // Nalu mark when Skyline beats the drive. Never changes the answer.
  useCelebrations({
    answered:
      configured &&
      !commitment &&
      !optionsLoading &&
      !driveLoading &&
      (verdict === "drive" || verdict === "transit" || verdict === "same"),
    skylineBeatsDrive:
      !commitment &&
      !arriveByActive &&
      computedPick === "skyline" &&
      driveTripEstimate.availability === "available" &&
      (activeDecision?.differenceMinutes ?? 0) > 0,
    tripKey: decisionKey,
  });
  const [naluPick, setNaluPick] = useState<TripChoiceKey | null>(null);
  useEffect(() => {
    if (chosenCard === null && !commitment) setNaluPick(computedPick);
  }, [computedPick, chosenCard, commitment]);
  const lockedChoice: TripChoiceKey | null =
    lockedMode === "drive" ? "drive" : lockedMode === "transit" ? choiceKeyFor(best) : null;
  const transitChoice = (key: "skyline" | "bus"): TripChoice => {
    const group = key === "skyline" ? choicePicks.skyline : choicePicks.bus;
    // A committed trip shows the boarded itinerary, not a fresher option.
    const option = lockedChoice === key && best ? best : group.option;
    return {
      key,
      title: key === "skyline" ? "Skyline" : "Bus",
      steps: option ? tripSteps(option) : null,
      minutes: option
        ? arriveByActive
          ? option.total_minutes
          : Math.max(0, Math.round((option.arrive_seconds - nowSeconds) / 60))
        : null,
      timeLabel: option
        ? arriveByActive
          ? `Leave ${clockFromSeconds(option.leave_by_seconds)}`
          : `Arrive ${clockFromSeconds(option.arrive_seconds)}`
        : null,
      late: arriveByActive && option !== null && !group.makesIt && lockedChoice !== key,
      status: option ? "ready" : optionsLoading ? "loading" : "empty",
      failed: rowCheckFailed({
        key,
        hasTrip: Boolean(option),
        skylineUnchecked,
        busUnchecked,
        railClosedForEvening,
        railNotRunningYet,
      }),
      asleep: key === "skyline" && !option && railClosedForEvening,
      emptyText:
        key === "skyline"
          ? skylineEmptyText({
              failed: skylineUnchecked,
              closedForEvening: railClosedForEvening,
              notRunningYet: railNotRunningYet,
              lastTrain: todayHours ? clockFromSeconds(Number(todayHours.last_seconds)) : null,
              firstTrain: todayHours ? clockFromSeconds(Number(todayHours.first_seconds)) : null,
            })
          : busEmptyText({ failed: busUnchecked }),
      // A rider with a car hears about the lot (only shown for Keoneʻae mornings).
      note:
        key === "skyline"
          ? [
              allowTimeNote(option),
              vehicleToSkyline === "vehicle" ? parkingNote(option, honoluluIsoDow(now)) : null,
            ]
              .filter(Boolean)
              .join(" ") || null
          : null,
      pick: naluPick === key,
      locked: lockedChoice === key,
    };
  };
  const driveChoiceMinutes =
    arriveByActive && drivePlan
      ? Math.round((drivePlan.arriveSeconds - drivePlan.leaveBySeconds) / 60)
      : driveDoorToDoorMinutes;
  const driveVia = drive?.corridorLabel
    ? `Via ${drive.corridorLabel.replace(/^Via\s+/i, "")}`
    : null;
  const driveChoice: TripChoice = {
    key: "drive",
    title: "Drive",
    // When Drive is the pick, the answer card already says "(parking not included)".
    steps: `${driveVia ?? "Driving"}${verdict === "drive" ? "" : " (parking not included)"}`,
    minutes: driveChoiceMinutes,
    timeLabel:
      arriveByActive && drivePlan
        ? `Leave ${clockFromSeconds(drivePlan.leaveBySeconds)}`
        : driveTripEstimate.arrivalTime !== null
          ? `Arrive ${clockFromSeconds(driveTripEstimate.arrivalTime)}`
          : null,
    late: arriveByActive && drivePlan !== null && !drivePlan.feasible,
    status: driveLoading
      ? "loading"
      : driveTripEstimate.availability === "available"
        ? "ready"
        : "empty",
    failed: driveTripEstimate.availability === "data-error",
    emptyText:
      driveTripEstimate.availability === "car-unavailable"
        ? "No car for this trip"
        : "Can’t check traffic right now",
    note: null,
    pick: naluPick === "drive",
    locked: lockedChoice === "drive",
    // A live, fresh reading only for leaving now; a future departure has no live delay.
    trafficDelayMinutes:
      arriveByActive || driveTripEstimate.source.quality !== "good"
        ? null
        : driveTripEstimate.trafficDelayMinutes,
  };
  // Rows follow what the rider has available. Each row that is shown has been
  // checked, even when no sensible trip exists (e.g. Mānoa: Skyline would
  // still need two buses); a row for something the rider can't use is left out.
  const tripChoices: TripChoice[] = [
    ...(resources.vehicle ? [driveChoice] : []),
    // Any Skyline trip shows, whoever is travelling. With a car available, in
    // either direction, the row is always there so the rider sees it was checked.
    // Outside Skyline's hours the row stays, to say it has stopped. A failed
    // Skyline search keeps it too, to say it couldn't be checked.
    ...(choicePicks.skyline.option ||
    lockedChoice === "skyline" ||
    railServiceClosed ||
    (skylineUnchecked && !optionsLoading) ||
    vehicleToSkyline !== "none"
      ? [transitChoice("skyline")]
      : []),
    transitChoice("bus"),
  ];
  // Rows that came back empty because their search failed: the call only
  // covers what Nalu could check, so the confidence badge says so.
  const skylineRowUnchecked = skylineUnchecked && !choicePicks.skyline.option && !railServiceClosed;
  const busRowUnchecked = busUnchecked && !choicePicks.bus.option;
  // When both rows are empty because both searches failed, the rows already
  // say so and the card explains it; a third mention is just repetition.
  const uncheckedNote =
    optionsLoading || !activeRegion().hasTransit
      ? null
      : skylineRowUnchecked && busRowUnchecked
        ? null
        : skylineRowUnchecked
          ? "Skyline couldn’t be checked"
          : busRowUnchecked
            ? "TheBus couldn’t be checked"
            : null;
  // "Try again" on a row that couldn't be checked: ask traffic and the timetable again.
  const retryChecks = async () => {
    forcedTrafficRefresh.current = true;
    await Promise.allSettled([
      queryClient.invalidateQueries({ queryKey: ["drive"] }),
      refetchPlan(),
    ]);
    forcedTrafficRefresh.current = false;
  };
  const pendingSteps = tripCheckingSteps({
    driveRow: Boolean(resources.vehicle),
    driveLoading,
    driveMinutes: driveChoice.status === "ready" ? driveChoice.minutes : null,
    hasTransit: activeRegion().hasTransit,
    transitLoading: optionsLoading,
    formatMinutes: formatDriveMinutes,
  });
  function chooseTrip(key: TripChoiceKey) {
    if (commitment) return;
    setChosenCard(key);
    if (key === "drive") return chooseMode("drive");
    const option = (key === "skyline" ? choicePicks.skyline : choicePicks.bus).option;
    if (!option) return;
    chooseMode("transit");
    setSelectedDeparture(optionIdentity(option));
  }
  const driveTrafficUnavailable = driveTripEstimate.availability === "data-error";
  const transitStandaloneAvailable =
    driveTrafficUnavailable && transitTripEstimate.availability === "available" && Boolean(best);
  // A Mapbox fallback has no usual-time baseline and no incident check, so "light" would be a
  // guess: say "unknown" and Nalu makes no claim about the road.
  const driveEvidencePartial = driveTripEstimate.source.partial === true;
  const naluHeroTrafficLevel: "light" | "moderate" | "heavy" | "severe" | "unknown" =
    driveEvidencePartial && !driveTripEstimate.majorIncident && (driveTripEstimate.trafficDelayMinutes ?? 0) < 5
      ? "unknown"
      : driveTripEstimate.majorIncident || (driveTripEstimate.trafficDelayMinutes ?? 0) >= 20
      ? "severe"
      : (driveTripEstimate.trafficDelayMinutes ?? 0) >= 10
        ? "heavy"
        : (driveTripEstimate.trafficDelayMinutes ?? 0) >= 5
          ? "moderate"
          : "light";
  const gap =
    !commitment && !arriveByActive && (verdict === "transit" || verdict === "drive")
      ? (activeDecision?.differenceMinutes ?? null)
      : null;
  const incidentDecides = verdict === "transit" && activeDecision.primary.kind === "major_incident";
  const currentDecisionSnapshot: DecisionSnapshot = {
    key: decisionKey,
    state:
      verdict === "same" ? "same" : verdict === "drive" || verdict === "transit" ? verdict : "same",
    driveMinutes: driveTripEstimate.expectedDurationMinutes,
    transitMinutes: transitTripEstimate.expectedDurationMinutes,
    driveDelayMinutes: driveTripEstimate.trafficDelayMinutes,
    railWaitMinutes: transitTripEstimate.railWaitMinutes,
    busWaitMinutes: transitTripEstimate.busWaitMinutes,
    majorIncident: Boolean(driveTripEstimate.majorIncident),
  };
  const decisionChanges = useMemo(() => {
    if (
      commitment ||
      !previousDecisionSnapshot ||
      previousDecisionSnapshot.key !== decisionKey ||
      !["drive", "transit", "same"].includes(verdict)
    )
      return [] as string[];
    const changes: string[] = [];
    if (previousDecisionSnapshot.state !== currentDecisionSnapshot.state) {
      const labels = { drive: "driving", transit: transitLabel, same: "neither option" } as const;
      changes.push(
        `Nalu changed the recommendation from ${labels[previousDecisionSnapshot.state]} to ${labels[currentDecisionSnapshot.state]}.`,
      );
    }
    const driveDelta = changedMinutes(
      currentDecisionSnapshot.driveMinutes,
      previousDecisionSnapshot.driveMinutes,
    );
    if (driveDelta !== null)
      changes.push(
        `Driving is now about ${Math.abs(driveDelta)} min ${driveDelta > 0 ? "slower" : "faster"} than your last check.`,
      );
    const transitDelta = changedMinutes(
      currentDecisionSnapshot.transitMinutes,
      previousDecisionSnapshot.transitMinutes,
    );
    if (transitDelta !== null)
      changes.push(
        `${transitLabel} is now about ${Math.abs(transitDelta)} min ${transitDelta > 0 ? "slower" : "faster"} than your last check.`,
      );
    const trafficDelta = changedMinutes(
      currentDecisionSnapshot.driveDelayMinutes,
      previousDecisionSnapshot.driveDelayMinutes,
    );
    if (trafficDelta !== null)
      changes.push(
        `Traffic is adding about ${Math.abs(trafficDelta)} min ${trafficDelta > 0 ? "more" : "less"} time than at your last check.`,
      );
    const railWaitDelta = changedMinutes(
      currentDecisionSnapshot.railWaitMinutes,
      previousDecisionSnapshot.railWaitMinutes,
    );
    if (railWaitDelta !== null)
      changes.push(
        `${transitUsesRail && !transitUsesBus ? "The next train" : "Your transit"} wait is about ${Math.abs(railWaitDelta)} min ${railWaitDelta > 0 ? "longer" : "shorter"} than at your last check.`,
      );
    const busWaitDelta = changedMinutes(
      currentDecisionSnapshot.busWaitMinutes,
      previousDecisionSnapshot.busWaitMinutes,
    );
    if (busWaitDelta !== null)
      changes.push(
        `Your bus wait is about ${Math.abs(busWaitDelta)} min ${busWaitDelta > 0 ? "longer" : "shorter"} than at your last check.`,
      );
    if (currentDecisionSnapshot.majorIncident && !previousDecisionSnapshot.majorIncident)
      changes.push("A crash or major slowdown is now affecting the drive.");
    if (!currentDecisionSnapshot.majorIncident && previousDecisionSnapshot.majorIncident)
      changes.push("The reported crash or major slowdown is no longer affecting the comparison.");
    return changes.slice(0, 3);
  }, [
    commitment,
    previousDecisionSnapshot,
    decisionKey,
    currentDecisionSnapshot.driveMinutes,
    currentDecisionSnapshot.transitMinutes,
    currentDecisionSnapshot.driveDelayMinutes,
    currentDecisionSnapshot.railWaitMinutes,
    currentDecisionSnapshot.busWaitMinutes,
    currentDecisionSnapshot.majorIncident,
    currentDecisionSnapshot.state,
    transitLabel,
    verdict,
  ]);
  useEffect(() => {
    if (commitment || !["drive", "transit", "same"].includes(verdict)) return;
    const historyState =
      verdict === "drive" || verdict === "transit" || verdict === "same" ? verdict : "same";
    decisionHistoryRef.current = {
      key: decisionKey,
      state: historyState,
      snapshot: currentDecisionSnapshot,
    };
  }, [
    commitment,
    verdict,
    decisionKey,
    currentDecisionSnapshot.driveMinutes,
    currentDecisionSnapshot.transitMinutes,
    currentDecisionSnapshot.driveDelayMinutes,
    currentDecisionSnapshot.railWaitMinutes,
    currentDecisionSnapshot.busWaitMinutes,
    currentDecisionSnapshot.majorIncident,
    currentDecisionSnapshot.state,
  ]);
  // The verdict only steers the view until the commuter commits; after that the
  // locked mode stays on screen for the rest of the trip.
  useEffect(() => {
    if (commitment) return;
    // No car for this trip (taking the bus): the drive view has nothing to show.
    if (!driveAvailable) setSelectedMode("transit");
    if (chosenCard !== null) return;
    if (verdict === "drive") setSelectedMode("drive");
    else if (verdict === "transit") setSelectedMode("transit");
  }, [verdict, inbound, commitment, chosenCard, driveAvailable]);
  const reasoning = commitment
    ? "Your selected trip stays locked while conditions update."
    : railClosedForEvening
      ? best
        ? driveAvailable
          ? `Skyline has ended for the evening. Nalu is comparing ${transitLabel} service with driving.`
          : `Skyline has ended for the evening. Nalu is showing ${transitLabel} trips.`
        : "Skyline has ended for the evening. Nalu is checking TheBus and other available transit options."
      : railNotRunningYet
        ? best
          ? driveAvailable
            ? `Skyline has not started yet today. Nalu is comparing ${transitLabel} service with driving.`
            : `Skyline has not started yet today. Nalu is showing ${transitLabel} trips.`
          : "Skyline has not started yet today. Nalu is checking available transit options."
        : // No driving: the rider chose no car, so don't say it's unavailable.
          tripAccess === "bus" && activeDecision.primary.text === CAR_UNAVAILABLE_TEXT
          ? "Showing trips without driving."
          : // "Drive gets you there about 30 min sooner" repeats the headline;
            // show the supporting reason instead, if there is one.
            activeDecision.primary.kind === "time_advantage"
            ? (activeDecision.supporting?.text ?? null)
            : activeDecision.primary.text;

  const whyNaluText = railClosedForEvening
    ? best
      ? `Skyline has finished service for the evening. Nalu is comparing the available ${transitLabel} trip with the live driving estimate.`
      : "Skyline has finished service for the evening. Nalu is checking TheBus and other available transit options before making the comparison."
    : railNotRunningYet
      ? best
        ? `Skyline has not started service yet. Nalu is comparing the available ${transitLabel} trip with the live driving estimate.`
        : "Skyline has not started service yet. Nalu is checking available transit options before making the comparison."
      : verdict === "drive"
        ? "Nalu compares the full trip from where you start to where you’re going, including getting to transit, waiting for your ride, and walking at the end—not just the freeway drive."
        : verdict === "transit"
          ? transitUsesRail && !transitUsesBus
            ? "The Skyline option includes getting to the station, waiting, the train ride, and the walk to your destination."
            : "The " +
              transitLabel +
              " option includes getting to transit, waiting, transfers, and the walk to your destination."
          : verdict === "same"
            ? "The estimated arrival times are close enough that neither option has a clear time advantage right now."
            : activeDecision.primary.text;

  const verdictConfidence: "high" | "moderate" | "low" =
    activeDecision.confidence === "high" ||
    activeDecision.confidence === "moderate" ||
    activeDecision.confidence === "low"
      ? activeDecision.confidence
      : "low";

  const decisionSignals = useMemo(() => {
    const signals: Array<{
      label: string;
      value: string;
      detail?: string;
      tone: "neutral" | "alert" | "positive";
    }> = [];

    const delay = Math.round(driveTripEstimate.trafficDelayMinutes ?? 0);
    // Scheduled HDOT roadwork lives in the Drive tab, not under live conditions.

    if (verdict === "drive") {
      const trafficValue =
        delay >= 15
          ? `Heavy · +${delay} min vs usual`
          : delay >= 5
            ? `Slower · +${delay} min vs usual`
            : delay > 0
              ? `Slightly slower · +${delay} min`
              : driveEvidencePartial
                ? "Live time only · no usual time to compare"
                : "Moving steady";
      signals.push({
        label: "Traffic",
        value: trafficValue,
        tone: delay >= 5 ? "alert" : "neutral",
      });

      const incident = driveTripEstimate.majorIncident ? drive?.incidents?.[0] : null;
      if (incident) {
        signals.push({
          label: "Road incident",
          value: incidentHeadline(incident),
          detail: incidentDetailText(incident) ?? incidentImpactText(incident),
          tone: "alert",
        });
      }
    } else if (verdict === "transit") {
      const railWait = Math.round(transitTripEstimate.railWaitMinutes ?? 0);
      const busWait = Math.round(transitTripEstimate.busWaitMinutes ?? 0);
      if (railWait >= 5)
        signals.push({
          label: "Train wait",
          value: `${railWait} min`,
          tone: railWait >= 10 ? "alert" : "neutral",
        });
      if (busWait >= 5)
        signals.push({
          label: "Bus wait",
          value: `${busWait} min`,
          tone: busWait >= 10 ? "alert" : "neutral",
        });
      if (drive?.incidents?.[0] && driveTripEstimate.majorIncident) {
        signals.push({
          label: "Road incident",
          value: incidentHeadline(drive.incidents[0]),
          detail: incidentDetailText(drive.incidents[0]) ?? incidentImpactText(drive.incidents[0]),
          tone: "neutral",
        });
      }
    } else {
      if (delay >= 5)
        signals.push({ label: "Traffic", value: `+${delay} min vs usual`, tone: "alert" });
      const incident = driveTripEstimate.majorIncident ? drive?.incidents[0] : null;
      if (incident) {
        signals.push({
          label: "Road incident",
          value: incidentHeadline(incident),
          detail: incidentDetailText(incident) ?? incidentImpactText(incident),
          tone: "alert",
        });
      }
      const railWait = Math.round(transitTripEstimate.railWaitMinutes ?? 0);
      if (railWait >= 5)
        signals.push({ label: "Train wait", value: `${railWait} min`, tone: "neutral" });
    }

    return signals.slice(0, 4);
  }, [
    drive,
    driveTripEstimate.expectedDurationMinutes,
    driveTripEstimate.trafficDelayMinutes,
    driveTripEstimate.majorIncident,
    transitTripEstimate.railWaitMinutes,
    transitTripEstimate.busWaitMinutes,
    transitLabel,
    verdict,
  ]);
  const destinationLabel = setup.destinationName || setup.destinationAddress || "your destination";
  const tripOriginLabel = reverseTrip
    ? destinationLabel
    : departingFromSavedHome
      ? "Home"
      : // Without a saved Home, the start is wherever the trip was set from.
        "Your starting point";
  const tripArrivalLabel = arrivingHome ? "Home" : destinationLabel;
  // A shared link may carry the destination, but never a saved place (home,
  // work, a friend's house); those links just open Nalu.
  const shareableDestination = useMemo(() => {
    const lat = setup.destLat;
    const lon = setup.destLon;
    if (arrivingHome || typeof lat !== "number" || typeof lon !== "number") return null;
    const isSaved = savedPlaces.some(
      (place) => Math.hypot((place.lat - lat) * 111_000, (place.lon - lon) * 102_000) < 200,
    );
    return isSaved ? null : { lat, lon, name: destinationLabel };
  }, [arrivingHome, setup.destLat, setup.destLon, savedPlaces, destinationLabel]);
  // A stop serves one direction, so the arriving stop and the boarding stop differ.
  const plannedInboundAccess = inbound && best?.legs[0]?.kind === "access" ? best.legs[0] : null;
  // The return banner must describe the chosen itinerary, not the stop saved during setup.
  const activeDestStopName = inbound
    ? plannedInboundAccess?.mode === "bus"
      ? plannedInboundAccess.from
      : null
    : setup.destStopName;
  const plannedInboundWalkM =
    plannedInboundAccess?.mode === "bus" && plannedInboundAccess.depart_seconds !== null && best
      ? (Math.max(0, plannedInboundAccess.depart_seconds - best.leave_by_seconds) / 60) * 80.47
      : null;
  const rawWalkM = inbound ? plannedInboundWalkM : setup.destStopWalkM;
  const activeDestWalkM = typeof rawWalkM === "number" ? rawWalkM : null;

  const timeline = useMemo(() => {
    if (!best) return [];
    const rows = best.legs.map((leg, legIndex) => {
      const isTransit = leg.mode === "bus" || leg.mode === "rail";
      const previousLeg = best.legs[legIndex - 1];
      const followsTransit = previousLeg?.mode === "bus" || previousLeg?.mode === "rail";
      return {
        seconds: leg.depart_seconds,
        legIndex,
        title:
          followsTransit && previousLeg
            ? `Get off at ${transitStopName(previousLeg, "to")}`
            : vehicleName(leg),
        detail:
          leg.mode === "walk" || leg.mode === "drive"
            ? followsTransit
              ? `${vehicleName(leg)} · ${leg.minutes} min to ${
                  titleCase(leg.to) || (arrivingHome ? "home" : "your destination")
                }${leg.mode === "walk" && leg.minutes !== null ? ` · ${formatDistance(leg.minutes * 80.47)}` : ""}${
                  leg.kind === "egress" && leg.mode === "drive" ? "" : ""
                }`
              : leg.kind === "access" && leg.mode === "walk"
                ? `Walk to ${withStation(stationLabel(leg.to) || titleCase(leg.to) || "the station")} · ${leg.minutes} min${
                    leg.minutes !== null ? ` · ${formatDistance(leg.minutes * 80.47)}` : ""
                  } · arrive platform ${clockFromSeconds(leg.arrive_seconds)}`
                : `${leg.minutes} min from ${titleCase(leg.from) || "your location"} to ${
                    titleCase(leg.to) || (arrivingHome ? "home" : "your destination")
                  }${leg.kind === "egress" && leg.mode === "drive" ? "" : ""}`
            : "",
        boardAt: isTransit ? transitStopName(leg, "from") : null,
        getOffAt: isTransit ? transitStopName(leg, "to") : null,
        arriveSeconds: isTransit ? leg.arrive_seconds : null,
        mode: leg.mode,
      };
    });
    const last = best.legs[best.legs.length - 1];
    rows.push({
      seconds: last?.arrive_seconds ?? null,
      legIndex: -1,
      title: arrivingHome ? "Arrive home" : "Arrive destination",
      detail: titleCase(last?.to) || setup.destinationName || setup.destinationAddress,
      boardAt: null,
      getOffAt: null,
      arriveSeconds: null,
      mode: "walk" as Leg["mode"],
    });
    return rows;
  }, [best, arrivingHome, setup.destinationName, setup.destinationAddress]);

  const commuteMapPoints = useMemo(() => {
    if (!best || !homePoint || !destPoint) return [];
    const origin = reverseTrip ? destPoint : homePoint;
    const destination = reverseTrip ? homePoint : destPoint;
    const originName = tripOriginLabel;
    const destinationName = tripArrivalLabel;
    const points: Array<{
      id: string;
      name: string;
      lat: number;
      lon: number;
      kind: "start" | "rail" | "bus" | "end";
    }> = [{ id: "start", name: originName, ...origin, kind: "start" }];

    const stopPoint = (name: string | null, stopId?: string | null) => {
      if (stopId) {
        const byId = itineraryStopCoords.find((row) => row.stop_id === stopId);
        if (byId && byId.stop_lat !== null && byId.stop_lon !== null) {
          return { lat: Number(byId.stop_lat), lon: Number(byId.stop_lon) };
        }
      }
      if (!name) return null;
      const normalized = name.trim().toLowerCase();
      const station = stationPoint(name, stopId);
      if (station) return station;
      const stop = itineraryStopCoords.find(
        (row) => (row.stop_name ?? "").trim().toLowerCase() === normalized,
      );
      if (!stop || stop.stop_lat === null || stop.stop_lon === null) return null;
      return { lat: Number(stop.stop_lat), lon: Number(stop.stop_lon) };
    };

    // The map should explain the itinerary, not expose every GTFS stop.
    // Rail stations are meaningful waypoints, so keep the Skyline station dots.
    // Bus stop sequences are used for the route line, but only the meaningful
    // boarding/alighting points get markers. Otherwise every bus stop looks
    // like a required transfer.
    best.legs.forEach((leg, index) => {
      if (leg.mode !== "rail" && leg.mode !== "bus") return;
      const transitKind: "rail" | "bus" = leg.mode;
      const sequence = itineraryLegSequences.find((item) => item.legIndex === index);
      const sequencePoints = sequence?.points ?? [];

      if (sequencePoints.length > 1) {
        if (leg.mode === "rail") {
          sequencePoints.forEach((stop, stopIndex) => {
            const station = stationPoint(stop.stopName);
            const point = station ?? { lat: stop.lat, lon: stop.lon };
            const last = points[points.length - 1];
            if (last && distanceM(last, point) < 20) return;
            points.push({
              id: `${leg.kind}-${index}-station-${stopIndex}-${stop.stopId}`,
              name: withStation(stationLabel(stop.stopName)),
              ...point,
              kind: "rail",
            });
          });
        } else {
          // For a bus leg, mark only the alighting stop. The boarding stop is
          // already represented by the preceding origin/rail/transfer point
          // when applicable. Access buses still need a boarding marker.
          const stopsToMark =
            leg.kind === "access"
              ? [sequencePoints[0], sequencePoints[sequencePoints.length - 1]]
              : [sequencePoints[sequencePoints.length - 1]];
          stopsToMark.forEach((stop, stopIndex) => {
            if (!stop) return;
            const point = { lat: stop.lat, lon: stop.lon };
            const last = points[points.length - 1];
            if (last && distanceM(last, point) < 20) return;
            points.push({
              id: `${leg.kind}-${index}-bus-end-${stopIndex}-${stop.stopId}`,
              name: titleCase(stop.stopName),
              ...point,
              kind: "bus",
            });
          });
        }
        return;
      }

      // Preserve a useful endpoint fallback when the timed stop sequence is unavailable.
      const endpoints: Array<[string | null, string | null | undefined]> = [
        [leg.from, leg.from_stop_id],
        [leg.to, leg.to_stop_id],
      ];
      const endpointIndexes = leg.mode === "bus" && leg.kind !== "access" ? [1] : [0, 1];
      endpointIndexes.forEach((endpointIndex) => {
        const [name, stopId] = endpoints[endpointIndex] ?? [null, null];
        const point = stopPoint(name, stopId ?? null);
        if (!name || !point) return;
        const last = points[points.length - 1];
        if (last && distanceM(last, point) < 20) return;
        points.push({
          id: `${leg.kind}-${index}-${endpointIndex}`,
          name: leg.mode === "rail" ? withStation(stationLabel(name)) : titleCase(name),
          ...point,
          kind: transitKind,
        });
      });
    });

    points.push({ id: "end", name: destinationName, ...destination, kind: "end" });
    return points;
  }, [
    best,
    homePoint,
    destPoint,
    reverseTrip,
    tripOriginLabel,
    tripArrivalLabel,
    itineraryStopCoords,
    itineraryLegSequences,
    stationCoords,
  ]);

  const transitSteps = useMemo(
    () => (best ? liveTripSteps(best.legs, arrivingHome) : []),
    [best, arrivingHome],
  );
  const transitMapSegments = useMemo<TransitMapSegment[]>(() => {
    if (!best || !homePoint || !destPoint) return [];
    const origin = reverseTrip ? destPoint : homePoint;
    const destination = reverseTrip ? homePoint : destPoint;
    const sequenceByLeg = new Map(
      itineraryLegSequences.map((sequence) => [sequence.legIndex, sequence]),
    );
    const pointForStop = (stopId?: string | null, stopName?: string | null) => {
      const row =
        (stopId ? itineraryStopCoords.find((stop) => stop.stop_id === stopId) : undefined) ??
        (stopName ? itineraryStopCoords.find((stop) => stop.stop_name === stopName) : undefined);
      return row && row.stop_lat !== null && row.stop_lon !== null
        ? { lat: Number(row.stop_lat), lon: Number(row.stop_lon) }
        : null;
    };
    /**
     * The Skyline alignment, drawn station by station. Used when a specific train
     * trip cannot be matched to the leg, so the rail line never collapses into a
     * straight line across Pearl Harbor.
     */
    const railLinePoints = (fromName?: string | null, toName?: string | null) => {
      if (!fromName || !toName || railLine.length === 0) return null;
      const fromIndex = railLine.findIndex((station) => station.stop_name === fromName);
      const toIndex = railLine.findIndex((station) => station.stop_name === toName);
      if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return null;
      const slice =
        fromIndex < toIndex
          ? railLine.slice(fromIndex, toIndex + 1)
          : railLine.slice(toIndex, fromIndex + 1).reverse();
      const points = slice.flatMap((station) =>
        station.stop_lat === null || station.stop_lon === null
          ? []
          : [{ lat: Number(station.stop_lat), lon: Number(station.stop_lon) }],
      );
      return points.length > 1 ? points : null;
    };
    return best.legs.flatMap<TransitMapSegment>((leg, legIndex): TransitMapSegment[] => {
      const sequence = sequenceByLeg.get(legIndex);
      if (sequence)
        return [
          {
            id: `transit-${legIndex}`,
            mode: sequence.mode,
            points: sequence.points.map(({ lat, lon }) => ({ lat, lon })),
          },
        ];
      if (leg.mode === "rail") {
        const alignment = railLinePoints(leg.from, leg.to);
        if (alignment)
          return [{ id: `rail-line-${legIndex}`, mode: "rail" as const, points: alignment }];
      }
      // A bus leg without a GTFS stop sequence must never be rendered as a
      // straight line between stops. That geometry can cross water or buildings
      // and falsely imply a route that the bus does not take. The sequence query
      // above is responsible for supplying the actual bus path.
      if (leg.mode === "bus") return [];
      const from = leg.kind === "access" ? origin : pointForStop(leg.from_stop_id, leg.from);
      const to = leg.kind === "egress" ? destination : pointForStop(leg.to_stop_id, leg.to);
      if (!from || !to) return [];
      return [{ id: `leg-${legIndex}`, mode: leg.mode, points: [from, to] }];
    });
  }, [
    best,
    homePoint,
    destPoint,
    reverseTrip,
    itineraryLegSequences,
    itineraryStopCoords,
    railLine,
  ]);

  // Tapping a step of the itinerary shows that leg on the map above.
  const [focusedLeg, setFocusedLeg] = useState<{ index: number; token: number } | null>(null);
  useEffect(() => setFocusedLeg(null), [best]);
  const focusLegPoints = useMemo(() => {
    if (focusedLeg === null || !best) return null;
    const own = transitMapSegments
      .filter((segment) =>
        new RegExp(`^(transit|rail-line|leg)-${focusedLeg.index}$`).test(segment.id),
      )
      .flatMap((segment) => segment.points);
    if (own.length >= 2) return own;
    // No drawn line for this leg (a bus with no stop sequence): show its stops.
    const leg = best.legs[focusedLeg.index];
    const stops = [
      [leg?.from_stop_id, leg?.from],
      [leg?.to_stop_id, leg?.to],
    ].flatMap(([id, name]) => {
      const row =
        (id ? itineraryStopCoords.find((stop) => stop.stop_id === id) : undefined) ??
        (name ? itineraryStopCoords.find((stop) => stop.stop_name === name) : undefined);
      return row && row.stop_lat !== null && row.stop_lon !== null
        ? [{ lat: Number(row.stop_lat), lon: Number(row.stop_lon) }]
        : [];
    });
    return stops.length > 0 ? stops : null;
  }, [focusedLeg, best, transitMapSegments, itineraryStopCoords]);
  function showLegOnMap(index: number) {
    setFocusedLeg((current) => ({ index, token: (current?.token ?? 0) + 1 }));
    // Only bring the map into view when it is not already on screen; never
    // yank the page when the rider can see the map move.
    const title = document.getElementById("trip-map-title");
    const rect = title?.getBoundingClientRect();
    const mapVisible = rect ? rect.top >= 0 && rect.top < window.innerHeight * 0.6 : false;
    if (title && !mapVisible) title.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  }

  // Drive view: straight door-to-door, no rail station or transit stops.
  const driveMapPoints = useMemo(() => {
    if (!homePoint || !destPoint) return [];
    const origin = reverseTrip ? destPoint : homePoint;
    const destination = reverseTrip ? homePoint : destPoint;
    return [
      { id: "start", name: tripOriginLabel, ...origin, kind: "start" as const },
      {
        id: "end",
        name: tripArrivalLabel,
        ...destination,
        kind: "end" as const,
      },
    ];
  }, [homePoint, destPoint, reverseTrip, tripOriginLabel, tripArrivalLabel]);

  const mapPoints = selectedMode === "drive" ? driveMapPoints : commuteMapPoints;
  // Drive mode traces the real road geometry TomTom used for the ETA.
  const driveMapPath = selectedMode === "drive" ? drive?.path : undefined;
  const driveTrafficSections = selectedMode === "drive" ? drive?.trafficSections : undefined;

  // Browse mode gets one line only, read at wherever the rider is standing now.
  const { data: browseWeather, isError: browseWeatherFailed } = useQuery({
    queryKey: ["browse-weather", browseStation?.lat?.toFixed(2), browseStation?.lon?.toFixed(2)],
    enabled: browseActive && Boolean(browseStation),
    staleTime: 20 * 60_000,
    refetchInterval: 20 * 60_000,
    retry: false,
    queryFn: () =>
      fetchWeather({
        data: {
          points: [
            { id: "browse", lat: browseStation!.lat, lon: browseStation!.lon, offsetMinutes: 0 },
          ],
          airLat: browseStation!.lat,
          airLon: browseStation!.lon,
        },
      }),
  });

  const browseWeatherLine = useMemo<WeatherLine | null>(() => {
    const reading = browseWeather?.moments[0];
    if (!reading) return null;
    if ((reading.precipPercent ?? 0) > 40) {
      return { text: "Rain in the area · good day for the train", tone: "rain", source: "NWS" };
    }
    const feels = reading.heatIndexF;
    const hot = feels !== null && feels > 88;
    const humid = (reading.humidityPercent ?? 0) > 75;
    if (hot && humid)
      return { text: `Hot and humid · feels like ${feels}°F`, tone: "heat", source: "NWS" };
    if (hot) return { text: `Hot out · feels like ${feels}°F`, tone: "heat", source: "NWS" };
    return airLine(browseWeather?.air?.category ?? 0);
  }, [browseWeather]);

  const browseWeatherSummary = useMemo(() => {
    const reading = browseWeather?.moments[0];
    const parts: string[] = [];
    if (reading?.heatIndexF !== null && reading?.heatIndexF !== undefined)
      parts.push(`${reading.heatIndexF}°`);
    if (reading?.shortForecast) parts.push(reading.shortForecast);
    const airCategory = browseWeather?.air?.category;
    if (airCategory === 1) parts.push("Good AQI");
    else if (airCategory === 2) parts.push("Moderate AQI");
    else if (airCategory === 3) parts.push("Poor AQI");
    else if (typeof airCategory === "number" && airCategory >= 4) parts.push("Unhealthy AQI");
    return weatherSummaryText(parts, {
      hasData: Boolean(browseWeather),
      failed: browseWeatherFailed,
      // Waiting for a location is still loading; a denied one with no
      // fallback station can't load.
      canLoad: Boolean(browseStation) || !browseLocationDenied,
    });
  }, [browseWeather, browseWeatherFailed, browseStation, browseLocationDenied]);

  async function refresh() {
    setRefreshing(true);
    setNow(new Date());
    forcedTrafficRefresh.current = true;
    const tasks: Array<Promise<unknown>> = [
      queryClient.invalidateQueries({ queryKey: ["drive"] }),
      queryClient.invalidateQueries({ queryKey: ["browse-h1"] }),
    ];
    if (browseActive) {
      tasks.push(refetchBrowseDepartures(), refetchEastboundTraffic(), refetchWestboundTraffic());
    }
    await Promise.allSettled(tasks);
    forcedTrafficRefresh.current = false;
    window.setTimeout(() => setRefreshing(false), 250);
  }

  function closeSetup() {
    if (!configured) window.localStorage.setItem(SETUP_DISMISSED_KEY, "1");
    setMapSetupDraft(null);
    setOnboardingOpen(false);
    setSettingsOpen(false);
  }

  function saveSetup(next: Setup, options: { quiet?: boolean } = {}) {
    if (!gate.tripCheck()) return;
    // A trip opened from a link asks nothing first: no sound unlock, no alerts question.
    if (!options.quiet) {
      // Unlock audio inside this tap so iOS Safari allows the arrival chime later.
      if (alertPrefs.sound) primeChimeAudio();
      requestCommuteNotificationPermission();
    }
    void refreshTrafficNow();
    // A direction chosen for a previous destination cannot override the new
    // trip's actual coordinates or saved Home shortcut.
    setOverride(null);
    window.localStorage.removeItem(DIRECTION_KEY);
    persist(next);
    setPageView("commute");
    setMapSetupDraft(null);
    window.localStorage.removeItem(SETUP_DISMISSED_KEY);
    setOnboardingOpen(false);
    setSettingsOpen(false);
  }

  /** Transit stops for a one-tap trip; missing stops fall back to a drive-only plan. */
  function findTripStops(
    origin: { lat: number; lon: number },
    destination: { lat: number; lon: number },
  ) {
    return stopFinder.find(origin, destination);
  }

  async function setMapStopAsStart(stop: NearbyMapStop) {
    if (mapStopActionBusyRef.current) return;
    mapStopActionBusyRef.current = true;
    setMapStopActionBusy(true);
    try {
      const { data, error } = await supabase.rpc("nearest_stop", {
        p_lat: stop.lat,
        p_lon: stop.lon,
        p_rail_only: true,
      });
      if (error || !data?.[0]) throw new Error("Could not find a rail station near this stop.");
      const next = {
        ...setup,
        homeLat: stop.lat,
        homeLon: stop.lon,
        homeStopId: data[0].stop_id,
        homeStopName: data[0].stop_name ?? "",
        startName: stop.stopName,
        startAccuracyM: null,
      };
      if (hasValidCoordinates({ lat: next.destLat, lon: next.destLon })) saveSetup(next);
      else {
        setMapSetupDraft(next);
        setOnboardingOpen(true);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not set this starting point.");
    } finally {
      mapStopActionBusyRef.current = false;
      setMapStopActionBusy(false);
    }
  }

  async function setMapStopAsDestination(stop: NearbyMapStop) {
    if (mapStopActionBusyRef.current || !browseUserPoint) return;
    mapStopActionBusyRef.current = true;
    setMapStopActionBusy(true);
    try {
      const { rail, back } = await findTripStops(browseUserPoint, stop);
      if (!rail) throw new Error("Could not find a rail station near your start.");
      saveSetup({
        ...emptySetup,
        allowDrive: true,
        homeLat: browseUserPoint.lat,
        homeLon: browseUserPoint.lon,
        homeStopId: rail.stop_id,
        homeStopName: rail.stop_name ?? "",
        destinationName: stop.stopName,
        destinationAddress: stop.stopName,
        destLat: stop.lat,
        destLon: stop.lon,
        // The tapped icon is the rider's exact destination stop, not a
        // similarly named stop chosen by a nearest-stop lookup.
        destStopId: stop.stopId,
        destStopName: stop.stopName,
        destStopWalkM: 0,
        destIsStopTap: true,
        destReturnStopId: back?.stop_id ?? "",
        destReturnStopName: back?.stop_name ?? "",
        destReturnWalkM: Number(back?.distance_m ?? 0),
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not set this destination.");
    } finally {
      mapStopActionBusyRef.current = false;
      setMapStopActionBusy(false);
    }
  }

  async function quickStartSavedPlace(slot: string, options: { auto?: boolean } = {}) {
    if (!options.auto && !gate.tripCheck()) return;
    const destination = resolveShortcut(savedPlaces, slot);
    if (destination && !options.auto) recordTripOpen(slot);
    if (!destination) {
      if (authLoading || !user || syncReadyUser !== user.id) {
        setRestoreSlot(slot);
        setAccountOpen(true);
      } else {
        setQuickPlaceSlot(slot);
      }
      return;
    }
    startTripToPlace(destination, options);
  }

  /** Build the trip from a start point to a destination and open it. Shared by the one-tap and link flows. */
  async function buildTripFrom(
    origin: { lat: number; lon: number; name?: string; accuracyM?: number | null },
    destination: { name: string; address: string; lat: number; lon: number },
    options: {
      quiet?: boolean;
      startStandIn?: boolean;
      destStandIn?: boolean;
      early?: boolean;
    } = {},
  ) {
    // The drive time starts now, beside the stop lookups, not after them.
    startDriveLookup(
      { lat: origin.lat, lon: origin.lon },
      { lat: destination.lat, lon: destination.lon },
    );
    if (options.early && earlyPlanOkRef.current) void sendEarlyPlan(origin, destination);
    const stops = await findTripStops(origin, destination);
    const { rail, out, back } = stops;
    saveSetup(
      {
        ...emptySetup,
        // Door-to-door driving must always be weighed for a one-tap trip.
        allowDrive: true,
        homeStopId: rail?.stop_id ?? "",
        homeStopName: rail?.stop_name ?? "",
        homeLat: origin.lat,
        homeLon: origin.lon,
        ...(origin.name ? { startName: origin.name } : {}),
        startAccuracyM: origin.name ? null : (origin.accuracyM ?? null),
        ...(options.startStandIn ? { startStandIn: true } : {}),
        ...(options.destStandIn ? { destStandIn: true } : {}),
        destinationName: destination.name,
        destinationAddress: destination.address,
        destLat: destination.lat,
        destLon: destination.lon,
        destStopId: out?.stop_id ?? "",
        destStopName: out?.stop_name ?? "",
        destStopWalkM: Number(out?.distance_m ?? 0),
        destReturnStopId: back?.stop_id ?? "",
        destReturnStopName: back?.stop_name ?? "",
        destReturnWalkM: Number(back?.distance_m ?? 0),
      },
      { quiet: options.quiet ?? false },
    );
  }

  /**
   * The link trip's search, sent now: the server finds the stops itself, so it doesn't wait for
   * the phone's own stop lookups. The phone still finds them (they are saved with the trip), and
   * only takes this answer when it matches exactly (trip-plan-early.ts).
   */
  async function sendEarlyPlan(
    origin: { lat: number; lon: number },
    destination: { lat: number; lon: number },
  ) {
    try {
      const stations = await queryClient.ensureQueryData({
        queryKey: ["rail-stations"],
        staleTime: RAIL_STATIONS_STALE_MS,
        queryFn: fetchRailStations,
      });
      const direction = resolveTripDirection({
        origin: { lat: origin.lat, lon: origin.lon },
        destination: { lat: destination.lat, lon: destination.lon },
        savedHome: findByKind(savedPlaces, "home"),
        manualInbound: null,
      });
      startEarlyTripPlan({
        arrivalStationId: null,
        arriveByTarget,
        browseStations: stations,
        vehicleToStation: vehicleToStation(accessResources("vehicle")),
        inbound: direction.inbound,
        now,
        nowSeconds,
        planMode: "leave-now",
        scheduleAfterSeconds: planScheduleAfterSeconds,
        setup: { ...emptySetup, homeStopId: "", destStopId: "" },
        tripDirection: direction,
      });
    } catch {
      /* no early search: the normal one runs */
    }
  }

  /** A link trip when location isn't available: the rider picked or searched a start. */
  async function startLinkTripFrom(place: StartPick, destinationOverride?: SharedDestination) {
    const dest = destinationOverride ?? linkTrip;
    if (!dest) return;
    if (isSamePlace(place, dest)) {
      toast(`That’s where you’re going. Pick a different start.`);
      return;
    }
    linkStartTakenRef.current = true;
    setLinkStatus((status) => nextLinkStatus(status, "start-chosen", true));
    try {
      await buildTripFrom(
        { lat: place.lat, lon: place.lon, name: place.name },
        { name: dest.name, address: dest.name, lat: dest.lat, lon: dest.lon },
        { quiet: true, startStandIn: Boolean(destinationOverride), destStandIn: true, early: true },
      );
      setLinkStatus((status) => nextLinkStatus(status, "built", true));
    } catch (error) {
      console.error("Link trip failed", error);
      linkStartTakenRef.current = false;
      toast.error("Nalu couldn’t build that trip right now.", {
        description: "Try another start.",
      });
      setLinkStatus((status) => nextLinkStatus(status, "failed", false));
    }
  }

  /** One-tap trip from where you are now to a place (saved, or from a shared link). */
  function startTripToPlace(
    destination: { label: string; name: string; address: string; lat: number; lon: number },
    options: { auto?: boolean; link?: boolean } = {},
  ) {
    // A link-opened trip asks nothing first: no sound unlock, no alerts question, no toasts.
    const link = Boolean(options.link);
    // Sound and the notification question need a tap; an automatic open has none.
    if (!options.auto) {
      if (alertPrefs.sound) primeChimeAudio();
      requestCommuteNotificationPermission();
    }
    void refreshTrafficNow();
    // Keep the destination: open the planner with "To" filled in and ask only for the start.
    const askForStart = () => {
      if (link) {
        setLinkStatus((status) => nextLinkStatus(status, "failed", false));
        return;
      }
      setMapSetupDraft({
        ...emptySetup,
        allowDrive: true,
        destinationName: destination.name,
        destinationAddress: destination.address,
        destLat: destination.lat,
        destLon: destination.lon,
      });
      setOnboardingOpen(true);
    };
    if (!navigator.geolocation) {
      if (!link)
        toast("Your location isn’t available on this device.", {
          description: `Choose where you're starting from to go to ${destination.label}.`,
        });
      askForStart();
      return;
    }

    const toastId = link
      ? undefined
      : toast.loading(`Finding the quickest trip to ${destination.label}…`);
    const toastOptions = <T extends object>(extra?: T) =>
      toastId === undefined ? { ...extra } : { id: toastId, ...extra };
    // Safety net: if location never answers (some browsers hang), open the picker.
    if (link)
      window.setTimeout(
        () =>
          setLinkStatus((status) => nextLinkStatus(status, "gave-up", linkStartTakenRef.current)),
        LOCATION_GIVE_UP_MS,
      );
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        // Someone typed a start while location was still loading: theirs wins.
        if (link && linkStartTakenRef.current) return;
        const origin = { lat: position.coords.latitude, lon: position.coords.longitude };
        try {
          if (isSamePlace(origin, destination)) {
            if (link) setLinkStatus((status) => nextLinkStatus(status, "same-place", false));
            toast.success(`You’re already at ${destination.label}.`, toastOptions());
            return;
          }
          if (link) linkStartTakenRef.current = true;
          await buildTripFrom({ ...origin, accuracyM: position.coords.accuracy }, destination, {
            quiet: link,
            destStandIn: link,
            early: link,
          });
          if (link) setLinkStatus((status) => nextLinkStatus(status, "built", true));
          const accuracy = position.coords.accuracy;
          const precision = Number.isFinite(accuracy)
            ? `Accurate to about ${formatDistance(accuracy)}`
            : "";
          const address = link
            ? null
            : await lookupOriginAddress({
                data: { lat: origin.lat, lon: origin.lon },
              }).catch(() => null);
          if (!link)
            toast.success(
              `Trip to ${destination.label} is ready.`,
              toastOptions({
                description:
                  [address?.label ? `Starting at ${address.label}` : null, precision || null]
                    .filter(Boolean)
                    .join(" · ") || undefined,
              }),
            );
        } catch (error) {
          console.error("Quick trip failed", error);
          if (link) {
            linkStartTakenRef.current = false;
            setLinkStatus((status) => nextLinkStatus(status, "failed", false));
            return;
          }
          toast.error(
            "Nalu couldn’t build that trip right now.",
            toastOptions({ description: "Try again or use WHERE TO?." }),
          );
        }
      },
      (error) => {
        if (isPermissionDeniedError(error)) recordLocationDenied();
        if (link) {
          setLinkStatus((status) =>
            nextLinkStatus(status, "location-unavailable", linkStartTakenRef.current),
          );
          return;
        }
        toast.error(
          "Share your location to start in one tap.",
          toastOptions({
            description: `Or choose where you're starting from to go to ${destination.label}.`,
          }),
        );
        askForStart();
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  }

  const setupDialog = (
    <>
      <AccountDialog
        open={accountOpen}
        onClose={() => {
          setAccountOpen(false);
          setRestoreSlot(null);
        }}
        restoreLabel={restoreSlot ? shortcutLabel(savedPlaces, restoreSlot) : null}
        restored={Boolean(restoreSlot && resolveShortcut(savedPlaces, restoreSlot))}
        syncStatus={placesSyncStatus}
        onRetry={() => {
          syncedUserRef.current = null;
          setSyncReadyUser(null);
          setSyncRetry((value) => value + 1);
        }}
        placeLabels={savedPlaces.map((place) => place.label)}
        onSearch={() => {
          setAccountOpen(false);
          setQuickPlaceSlot(restoreSlot);
          setRestoreSlot(null);
        }}
        onStart={() => {
          const slot = restoreSlot;
          setAccountOpen(false);
          setRestoreSlot(null);
          if (slot) void quickStartSavedPlace(slot);
        }}
      />
      <QuickPlaceDialog
        slot={quickPlaceSlot}
        places={savedPlaces}
        onClose={() => setQuickPlaceSlot(null)}
        onSave={(next) => {
          persistPlaces(next);
          setQuickPlaceSlot(null);
        }}
      />
      <SetupDialog
        open={onboardingOpen || settingsOpen}
        firstRun={onboardingOpen}
        setup={mapSetupDraft ?? setup}
        onClose={closeSetup}
        onSave={saveSetup}
        alertPrefs={alertPrefs}
        onAlertPrefsChange={saveAlertPrefs}
        savedPlaces={savedPlaces}
        onPlacesChange={persistPlaces}
        initialPage={settingsOpen ? settingsPage : null}
      />
    </>
  );

  // A shared link (ridenalu.com/?to=lat,lon&name=…) opens that trip once, from
  // wherever the person is. The link is cleaned from the address bar first.
  const sharedLinkTried = useRef(false);
  useEffect(() => {
    if (sharedLinkTried.current || !hydrated || commitment) return;
    sharedLinkTried.current = true;
    const shared = parseSharedDestination(window.location.search);
    if (!shared) return;
    const timing = parseSharedTiming(window.location.search);
    const sharedStart = parseSharedStart(window.location.search);
    const url = new URL(window.location.href);
    url.searchParams.delete("to");
    url.searchParams.delete("name");
    url.searchParams.delete("when");
    url.searchParams.delete("time");
    url.searchParams.delete("from");
    url.searchParams.delete("fromname");
    window.history.replaceState(
      window.history.state,
      "",
      url.pathname + (url.search || "") + url.hash,
    );
    try {
      window.sessionStorage.setItem("nalu-autoopen-done", "1");
    } catch {
      /* ignore */
    }
    earlyPlanOkRef.current = timing ? timing.mode === "leave-now" : planMode === "leave-now";
    // The destination's stop lookups need no start point: begin them now, not after location.
    stopFinder.warmDestination(shared);
    // From the commute picker: its already-checked answer for this exact pair, shown at once.
    if (sharedStart && (refFromUrl(window.location.search) ?? "").startsWith("picker-")) {
      const earlier = readHandoff(sharedStart, shared, Date.now());
      if (earlier)
        setPickerPreview({
          sample: earlier,
          from: { lat: sharedStart.lat, lon: sharedStart.lon },
          to: { lat: shared.lat, lon: shared.lon },
        });
    }
    // A guide's "Try this trip" panel can also pick Leave now or Arrive by + time.
    if (timing?.mode === "arrive-by") {
      choosePlanMode("arrive-by");
      chooseArriveBy(timing.time);
    } else if (timing) {
      choosePlanMode("leave-now");
    }
    // A link trip asks nothing first, so the "How should Nalu plan your trip?"
    // question is answered with the usual default (a car may be used). The trip
    // screen still shows "Based on: …" with Change for anyone who needs no car.
    setAccessAnswer("vehicle");
    setAccessFromLink(accessIsLinkDefault("link-default"));
    // The home / guide picker names the start too: plan from there, no location needed.
    if (sharedStart && !isSamePlace(sharedStart, shared)) {
      void startLinkTripFrom(
        {
          name: sharedStart.name,
          address: sharedStart.name,
          lat: sharedStart.lat,
          lon: sharedStart.lon,
        },
        shared,
      );
      return;
    }
    startTripToPlace(
      {
        label: shared.name,
        name: shared.name,
        address: shared.name,
        lat: shared.lat,
        lon: shared.lon,
      },
      { auto: true, link: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, commitment]);

  // Open the trip this person usually takes now, once per visit, only when the
  // habit is real (see trip-habits), location is already allowed, and they
  // haven't said "Not now" three times in a row. "Where to?" stays one tap away.
  const autoOpenTried = useRef(false);
  useEffect(() => {
    if (
      autoOpenTried.current ||
      !hydrated ||
      authLoading ||
      configured ||
      onboardingOpen ||
      commitment
    )
      return;
    // Signed-in riders land on Browse; their usual trip is one tap away there.
    if (!mayAutoOpenUsualTrip({ signedIn: Boolean(user) })) return;
    if (savedPlaces.length === 0) return;
    autoOpenTried.current = true;
    try {
      if (window.sessionStorage.getItem("nalu-autoopen-done") === "1") return;
      window.sessionStorage.setItem("nalu-autoopen-done", "1");
    } catch {
      return;
    }
    if (!autoOpenAllowed()) return;
    const slot = predictSlot(readHabits(), Date.now());
    const place = slot ? resolveShortcut(savedPlaces, slot) : null;
    if (!slot || !place || !navigator.permissions?.query) return;
    void navigator.permissions
      .query({ name: "geolocation" as PermissionName })
      .then((status) => {
        if (status.state !== "granted") return;
        void quickStartSavedPlace(slot, { auto: true });
        let dismissed = false;
        toast(`Your usual trip to ${place.label}`, {
          description: "Opened it for you.",
          duration: 8000,
          action: {
            label: "Not now",
            onClick: () => {
              dismissed = true;
              noteIgnored();
              endTrip();
            },
          },
          onAutoClose: () => {
            if (!dismissed) noteUsed();
          },
        });
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, authLoading, user?.id, configured, onboardingOpen, commitment, savedPlaces.length]);

  // A trip opened from a link: the destination and the three rows right away, or
  // "Where are you starting?" when location isn't available. Never Browse, never a question.
  const linkScreen = linkTripScreen({
    hasLink: hydrated && linkTrip !== null,
    tripUnderWay: Boolean(commitment),
    status: linkStatus,
  });
  if (linkTrip && linkScreen !== "none") {
    return (
      <>
        <LinkTripStart
          destination={linkTrip.name}
          mode={linkScreen}
          preview={
            pickerPreview &&
            samePickerPoint(pickerPreview.to, linkTrip) &&
            Date.now() - pickerPreview.sample.checkedAt <= LIVE_SAMPLE_SHOW_MS
              ? pickerPreview.sample
              : null
          }
          onPickStart={(place) => void startLinkTripFrom(place)}
          onChooseStart={() => {
            setLinkStatus((status) =>
              nextLinkStatus(status, "location-unavailable", linkStartTakenRef.current),
            );
          }}
          onRetryLocation={() => {
            linkStartTakenRef.current = false;
            setLinkStatus((status) => nextLinkStatus(status, "start-chosen", false));
            startTripToPlace(
              {
                label: linkTrip.name,
                name: linkTrip.name,
                address: linkTrip.name,
                lat: linkTrip.lat,
                lon: linkTrip.lon,
              },
              { auto: true, link: true },
            );
          }}
        />
      </>
    );
  }

  if (browseActive) {
    return (
      <>
        <PullToRefresh onRefresh={refresh} refreshing={refreshing} enabled={!browseSheetOn} />
      {browseSheetOn ? (
        <>
          <BrowseSheetScreen onOpenSettings={() => openSettingsList()} />
          {setupDialog}
        </>
      ) : (
      <BrowseScreen
        browseDeparturesFailed={browseDeparturesFailed}
        browseDeparturesLoading={browseDeparturesLoading}
        browseDirections={browseDirections}
        browseFar={browseFar}
        browseHome={browseHome}
        browseLocationDenied={browseLocationDenied}
        browseStation={browseStation}
        browseStations={browseStations}
        browseUserPoint={browseUserPoint}
        browseWalkMinutes={browseWalkMinutes}
        browseWeather={browseWeather}
        browseWeatherFailed={browseWeatherFailed}
        browseWeatherLine={browseWeatherLine}
        browseWeatherSummary={browseWeatherSummary}
        browseWork={browseWork}
        eastboundTraffic={eastboundTraffic}
        eastboundTrafficFailed={eastboundTrafficFailed}
        eastboundTrafficLoading={eastboundTrafficLoading}
        feederBuses={feederBuses}
        gate={gate}
        locationDenied={locationDenied}
        mapStopActionBusy={mapStopActionBusy}
        nearbyStops={nearbyStops}
        nearbyStopsLoading={nearbyStopsLoading}
        now={now}
        nowSeconds={nowSeconds}
        online={online}
        openSettingsList={openSettingsList}
        persistPlaces={persistPlaces}
        quickStartSavedPlace={quickStartSavedPlace}
        refresh={refresh}
        refreshing={refreshing}
        rememberBrowseStation={rememberBrowseStation}
        savedPlaces={savedPlaces}
        selectedNearbyStop={selectedNearbyStop}
        setAccountOpen={setAccountOpen}
        setMapStopAsDestination={setMapStopAsDestination}
        setMapStopAsStart={setMapStopAsStart}
        setOnboardingOpen={setOnboardingOpen}
        setPageView={setPageView}
        setRestoreSlot={setRestoreSlot}
        setSelectedNearbyStopId={setSelectedNearbyStopId}
        setStationExpanded={setStationExpanded}
        setupDialog={setupDialog}
        stationExpanded={stationExpanded}
        stationParking={stationParking}
        timeText={timeText}
        trainsEveryMinutes={trainsEveryMinutes}
        user={user}
        westboundTraffic={westboundTraffic}
        trafficLabels={
          riderRoute
            ? {
                title: "Your drive",
                first: `To ${setup.destinationName || "destination"}`,
                second: "Return trip",
              }
            : undefined
        }
        westboundTrafficFailed={westboundTrafficFailed}
        westboundTrafficLoading={westboundTrafficLoading}
      />
      )}
      </>
    );
  }

  // After the destination is chosen and before any result: what works for this trip.
  if (needsAccessAnswer) {
    return (
      <main className="nh nh-commute nh-pad-x min-h-dvh bg-page-gradient pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] text-foreground">
        <Waves />
        <div className="mx-auto flex w-full max-w-[680px] flex-col">
          <CommuteHeader
            heading={arrivingHome ? "Heading home" : "Heading out"}
            timeText={timeText}
            onAccount={() => {
              setRestoreSlot(null);
              setAccountOpen(true);
            }}
            onSettings={() => openSettingsList()}
            onBrowse={() => setPageView("browse")}
          />
          <TripAccessQuestion
            destination={tripArrivalLabel}
            current={previousAccess}
            onChoose={chooseTripAccess}
            onBack={() => {
              track("trip_access_skipped");
              setPageView("browse");
            }}
          />
        </div>
        {setupDialog}
      </main>
    );
  }

  return (
    <main
      className={`nh nh-commute nh-pad-x min-h-dvh bg-page-gradient pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] text-foreground ${verdict === "transit" ? "commute-radiance-rail" : verdict === "drive" ? "commute-radiance-drive" : ""}`}
    >
      <Waves />
      <PullToRefresh onRefresh={refresh} refreshing={refreshing} enabled={!commitment} />
      <div className="mx-auto flex w-full max-w-[680px] flex-col">
        <CommuteHeader
          heading={arrivingHome ? "Heading home" : "Heading out"}
          timeText={timeText}
          onAccount={() => {
            setRestoreSlot(null);
            setAccountOpen(true);
          }}
          onSettings={() => openSettingsList()}
          onBrowse={() => setPageView("browse")}
        />

        {showCarDefaultNote({ fromLinkDefault: accessFromLink, access: tripAccess }) && (
          <CarDefaultNote onNoCar={() => chooseTripAccess("bus")} />
        )}

        {showApproach && approach && (
          <ApproachBanner
            state={approach.state}
            stopsAway={approach.stopsAway}
            minutesToAlight={approach.minutesToAlight}
            nextStopName={approach.nextStopName}
            alightName={approach.alightName}
            vehicle={approach.vehicle}
            live={approach.live}
            onDismiss={() => setApproachDismissed(`${approach.key}-${approach.state}`)}
          />
        )}
        {lockedMode === "transit" && !(showApproach && approach) && (
          <SettingsHint
            id="transit-stop-alerts"
            label="Stop alerts: choose sound or vibration"
            onOpen={() => openSettingsAt("alerts")}
            className="mt-3 self-start"
          />
        )}

        <div
          role="group"
          aria-label="Trip direction"
          className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-surface-raised p-1"
        >
          {[
            { label: "To destination", value: false },
            { label: savedHome ? "To home" : "Return trip", value: true },
          ].map((tab) => (
            <button
              key={tab.label}
              aria-pressed={inbound === tab.value}
              onClick={() => chooseDirection(tab.value)}
              className={`min-h-11 rounded-full text-sm font-semibold transition-colors ${
                inbound === tab.value
                  ? "bg-recommended text-recommended-foreground"
                  : "text-muted-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <DataExpiryNotice />
        {!online && (
          <p
            role="status"
            className="mt-3 rounded-lg border border-border bg-surface-raised px-4 py-3 text-sm text-muted-foreground"
          >
            You’re offline. Your trip stays visible; live traffic and arrivals will refresh when you
            reconnect.
          </p>
        )}

        <ArriveBySection
          activeSavedPlace={activeSavedPlace}
          arriveByComparison={arriveByComparison}
          arriveByInput={arriveByInput}
          arriveByPassed={arriveByPassed}
          arriveByTarget={arriveByTarget}
          arrivingHome={arrivingHome}
          chooseArriveBy={chooseArriveBy}
          choosePlanMode={choosePlanMode}
          drive={drive}
          driveArrival={driveArrival}
          driveAvailable={driveAvailable}
          driveBasisLabel={driveBasisLabel}
          driveBufferNote={driveBufferNote}
          driveLoading={driveLoading}
          drivePlan={drivePlan}
          driveWindow={driveWindow}
          nowSeconds={nowSeconds}
          optionsFailed={optionsFailed}
          optionsLoading={optionsLoading}
          planMode={planMode}
          railClosedForEvening={railClosedForEvening}
          railNotRunningYet={railNotRunningYet}
          resources={resources}
          todayHours={todayHours}
          transitLabel={transitLabel}
          transitPick={transitPick}
          tripAccess={tripAccess}
          tripArrivalLabel={tripArrivalLabel}
        />

        {pickerPreviewShown && pickerPreview ? (
          <section
            aria-label="Earlier check from the commute picker"
            className="glass-panel -mx-2 mt-5 rounded-2xl px-5 py-5"
          >
            <SampleAnswer sample={pickerPreview.sample} nowMs={Date.now()} />
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              Nalu is running its own full check for your trip now.
            </p>
          </section>
        ) : null}
        <VerdictSection
          activeDecision={activeDecision}
          arriveByActive={arriveByActive}
          best={best}
          chooseTrip={chooseTrip}
          chooseTripAccess={chooseTripAccess}
          commitment={commitment}
          configured={configured}
          decisionChanges={decisionChanges}
          decisionSignals={decisionSignals}
          drive={drive}
          driveArrival={driveArrival}
          driveBufferNote={driveBufferNote}
          driveDoorToDoorMinutes={driveDoorToDoorMinutes}
          driveLoading={driveLoading}
          drivePlan={drivePlan}
          driveRange={driveRange}
          driveTripEstimate={driveTripEstimate}
          driveWindow={driveWindow}
          now={now}
          nowSeconds={nowSeconds}
          options={options}
          optionsFailed={optionsFailed}
          optionsLoading={optionsLoading}
          onRetry={retryChecks}
          pendingSteps={pendingSteps}
          planPlaceholder={planPlaceholder}
          reasoning={reasoning}
          selectedChoice={selectedChoice}
          transitLabel={transitLabel}
          transitRange={transitRange}
          transitStandaloneAvailable={transitStandaloneAvailable}
          transitTripEstimate={transitTripEstimate}
          transitWindow={transitWindow}
          tripAccess={tripAccess}
          accessAssumed={tripAccess === "vehicle" && accessFromLink}
          tripArrivalLabel={tripArrivalLabel}
          tripChoices={tripChoices}
          tripDirection={tripDirection}
          uncheckedNote={uncheckedNote}
          verdict={verdict}
          verdictConfidence={verdictConfidence}
          whyNaluText={whyNaluText}
        />

        <VerdictFollowUpSection
          activeDecision={activeDecision}
          activeSavedPlace={activeSavedPlace}
          arriveByTarget={arriveByTarget}
          arrivingHome={arrivingHome}
          commitment={commitment}
          configured={configured}
          drive={drive}
          driveDoorToDoorMinutes={driveDoorToDoorMinutes}
          driveLoading={driveLoading}
          driveTripEstimate={driveTripEstimate}
          naluHeroTrafficLevel={naluHeroTrafficLevel}
          now={now}
          optionsLoading={optionsLoading}
          savedPlaces={savedPlaces}
          shareableDestination={shareableDestination}
          transitLabel={transitLabel}
          transitTripEstimate={transitTripEstimate}
          tripArrivalLabel={tripArrivalLabel}
          tripDirection={tripDirection}
          verdict={verdict}
          weather={weather}
          persistPlaces={persistPlaces}
          start={
            setup.startStandIn
              ? { standIn: true }
              : { name: setup.startName, accuracyM: setup.startAccuracyM }
          }
          destIsTappedStop={setup.destIsStopTap === true || setup.destStandIn === true}
          placesSyncReady={!authLoading && (!user || (syncReadyUser === user.id && placesSyncStatus !== "loading"))}
        />

        <TripCommitmentSection
          best={best}
          commitment={commitment}
          commitMode={commitMode}
          configured={configured}
          drive={drive}
          driveAvailable={driveAvailable}
          driveTripEstimate={driveTripEstimate}
          endTrip={endTrip}
          gate={gate}
          liveDrive={liveDrive}
          liveEta={liveEta}
          lockedMode={lockedMode}
          selectedMode={selectedMode}
          setAlertPrefs={setAlertPrefs}
          setNavMuted={setNavMuted}
          transitLabel={transitLabel}
          transitTripEstimate={transitTripEstimate}
          transitUsesBus={transitUsesBus}
          transitUsesRail={transitUsesRail}
          tripArrivalLabel={tripArrivalLabel}
          tripDirection={tripDirection}
        />

        {!commitment &&
          tripDirection.from.lat !== null &&
          tripDirection.from.lon !== null &&
          tripDirection.to.lat !== null &&
          tripDirection.to.lon !== null && (
            <WalkCard
              from={{ lat: tripDirection.from.lat, lon: tripDirection.from.lon }}
              to={{ lat: tripDirection.to.lat, lon: tripDirection.to.lon }}
            />
          )}

        {!commitment && (
          <TellNaluLink
            tripNote={`Trip to ${tripArrivalLabel} (${planMode === "arrive-by" ? "arrive by" : "leave now"})`}
          />
        )}

        {!commitment &&
          !activeRegion().hasTransit &&
          tripDirection.to.lat !== null &&
          tripDirection.to.lon !== null && (
            <RideCard
              destination={{
                lat: tripDirection.to.lat,
                lon: tripDirection.to.lon,
                name: tripArrivalLabel,
              }}
            />
          )}

        <MapSection
          best={best}
          commitment={commitment}
          confirmedBusArrival={confirmedBusArrival}
          corridorLandmarks={corridorLandmarks}
          drive={drive}
          driveMapPath={driveMapPath}
          driveTo={driveTo}
          driveTrafficSections={driveTrafficSections}
          drivingCommitted={drivingCommitted}
          endTrip={endTrip}
          focusedLeg={focusedLeg}
          focusLegPoints={focusLegPoints}
          handleRouteStateChange={handleRouteStateChange}
          headingUpNav={headingUpNav}
          liveDrive={liveDrive}
          liveEta={liveEta}
          lockedMode={lockedMode}
          mapPoints={mapPoints}
          navBasis={navBasis}
          navBearing={navBearing}
          navMuted={navMuted}
          navPath={navPath}
          nextTurn={nextTurn}
          incidentNotice={incidentNotice ?? routeNotice}
          nowSeconds={nowSeconds}
          openSettingsAt={openSettingsAt}
          rerouting={rerouting}
          rescue={rescue}
          riderHeading={riderHeading}
          riderPoint={riderPoint}
          riderSpeed={riderSpeed}
          selectedMode={selectedMode}
          setNavMuted={setNavMuted}
          setRescue={setRescue}
          transitMapSegments={transitMapSegments}
          transitSteps={transitSteps}
          tripArrivalLabel={tripArrivalLabel}
          tripOriginLabel={tripOriginLabel}
        />

        {/* H-1 conditions live on Browse; on a trip, "Nalu is watching" covers the route. */}

        <ModeDetailsSection
          arrivingHome={arrivingHome}
          best={best}
          commuteMapPoints={commuteMapPoints}
          drive={drive}
          driveAvailable={driveAvailable}
          driveBasisLabel={driveBasisLabel}
          driveDoorToDoorMinutes={driveDoorToDoorMinutes}
          driveFailed={driveFailed}
          driveLoading={driveLoading}
          driveRange={driveRange}
          driveTripEstimate={driveTripEstimate}
          driveWeatherLines={driveWeatherLines}
          focusedLeg={focusedLeg}
          incidentDecides={incidentDecides}
          itineraryRange={itineraryRange}
          liveBus={liveBus}
          liveBusRefreshing={liveBusRefreshing}
          options={options}
          optionsLoading={optionsLoading}
          selectedMode={selectedMode}
          setSelectedDeparture={setSelectedDeparture}
          showLegOnMap={showLegOnMap}
          transitDiagnostic={transitDiagnostic}
          transitLabel={transitLabel}
          tripArrivalLabel={tripArrivalLabel}
          tripOriginLabel={tripOriginLabel}
          verdict={verdict}
          weatherLines={weatherLines}
        />

        <Button
          variant="outline"
          onClick={endTrip}
          className="mt-2 h-14 w-full border-primary/50 bg-primary/10 text-base font-semibold text-primary hover:bg-primary/15 hover:text-primary"
        >
          <RotateCcw className="size-5" /> End trip
        </Button>

        <footer className="mt-auto flex items-center justify-between border-t border-border pt-5 text-sm text-muted-foreground">
          <span>
            {activeRegion().hasTransit
              ? "Bus and rail times from TheBus timetable"
              : "Drive times from live traffic (TomTom, or Mapbox when TomTom is unavailable)"}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={refresh}
            disabled={refreshing}
            className="text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className={refreshing ? "animate-spin" : ""} /> Refresh
          </Button>
        </footer>
      </div>

      {setupDialog}
    </main>
  );
}
