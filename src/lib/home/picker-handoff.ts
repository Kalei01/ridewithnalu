import { sampleIsCurrent, type LiveSample } from "./live-sample";

/**
 * Picker -> app handoff. When the commute picker shows an answer, it leaves that answer in this
 * tab's sessionStorage, keyed by the start and the destination. "Open in Nalu" (a link with
 * from= and to=) then shows it at once, labelled with its age, while the app runs its own full
 * check, which always replaces it. Nothing is sent to a server, so it costs no extra request.
 */
const PREFIX = "nalu-picker-handoff-v1:";

/** Funnel ref tags from the commute picker all start with this (picker-home, picker-guide-hours, ...). */
export const PICKER_REF_PREFIX = "picker-";
/** True when a ref (the `ref` URL parameter) came from the commute picker. */
export const isPickerRef = (ref: string | null | undefined): boolean =>
  typeof ref === "string" && ref.startsWith(PICKER_REF_PREFIX);

export type PickerPoint = { lat: number; lon: number };
type Stored = { v: 1; from: PickerPoint; to: PickerPoint; sample: LiveSample };
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const place = (p: PickerPoint) => `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;
export const handoffKey = (from: PickerPoint, to: PickerPoint) =>
  `${PREFIX}${place(from)}>${place(to)}`;

/** True when two points are the same place to five decimals (about a metre), as the key uses. */
export const samePickerPoint = (a: PickerPoint, b: PickerPoint) => place(a) === place(b);

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const isPoint = (p: unknown): p is PickerPoint =>
  typeof p === "object" &&
  p !== null &&
  finite((p as PickerPoint).lat) &&
  finite((p as PickerPoint).lon);

/** The shape the card needs; anything else in storage is ignored, never shown. */
function isSample(s: unknown): s is LiveSample {
  if (typeof s !== "object" || s === null) return false;
  const x = s as LiveSample;
  return (
    finite(x.checkedAt) &&
    typeof x.from === "string" &&
    typeof x.to === "string" &&
    Array.isArray(x.rows) &&
    x.rows.length > 0 &&
    x.rows.every(
      (r) =>
        (r.key === "drive" || r.key === "skyline" || r.key === "bus") &&
        (r.minutes === null || finite(r.minutes)),
    ) &&
    (x.pick === null || x.pick === "drive" || x.pick === "skyline" || x.pick === "bus") &&
    (x.driveSource === "tomtom" || x.driveSource === "mapbox")
  );
}

function defaultStore(): Store | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

/** Called by the picker whenever it renders an answer. */
export function saveHandoff(
  from: PickerPoint,
  to: PickerPoint,
  sample: LiveSample,
  store: Store | null = defaultStore(),
) {
  if (!store) return;
  try {
    store.setItem(
      handoffKey(from, to),
      JSON.stringify({ v: 1, from, to, sample } satisfies Stored),
    );
  } catch {
    /* storage full or blocked: the app simply runs its own check */
  }
}

/**
 * The picker's answer for exactly this start and destination, or null when there is none, it is
 * older than 15 minutes, or it belongs to a different pair.
 */
export function readHandoff(
  from: PickerPoint,
  to: PickerPoint,
  nowMs: number,
  store: Store | null = defaultStore(),
): LiveSample | null {
  if (!store) return null;
  try {
    const key = handoffKey(from, to);
    const raw = store.getItem(key);
    if (!raw) return null;
    const stored = JSON.parse(raw) as Partial<Stored> | null;
    if (
      !stored ||
      stored.v !== 1 ||
      !isPoint(stored.from) ||
      !isPoint(stored.to) ||
      handoffKey(stored.from, stored.to) !== key ||
      !isSample(stored.sample)
    )
      return null;
    if (!sampleIsCurrent(stored.sample, nowMs)) {
      store.removeItem(key);
      return null;
    }
    return stored.sample;
  } catch {
    return null;
  }
}

/**
 * Whether the app shows the picker's earlier answer. Only for a Leave-now trip (the picker's
 * check is a Leave-now check, never an Arrive By one), only for its own pair, only while the
 * app's own check is still running, and only while it is under 15 minutes old.
 */
export function showPickerPreview(input: {
  sample: LiveSample | null;
  samePair: boolean;
  arriveBy: boolean;
  underWay: boolean;
  appChecking: boolean;
  nowMs: number;
}): boolean {
  return (
    input.sample !== null &&
    input.samePair &&
    !input.arriveBy &&
    !input.underWay &&
    input.appChecking &&
    sampleIsCurrent(input.sample, input.nowMs)
  );
}
