/**
 * Server side of the island-wide traffic list: Honolulu Police reports turned
 * into plain words. It says only what the report says: what was reported, where
 * and when. No delay, no lanes, no "cleared".
 */
import { hpdPlaceText, hpdTimestamp } from "./drive/hpd-incidents";
import type { TrafficKind, TrafficReport } from "./traffic-view";

/** The raw address and cross-reference are for placing the report; they are never sent on. */
export type PlacedInput = TrafficReport & { address: string; location: string | null };

/** Police type → the closest plain label. Nothing the report doesn't say is added. */
const TYPES: Array<[RegExp, TrafficKind, string]> = [
  [/(MVC|COLLISION|ACCIDENT|CRASH).*TOW/, "collision", "Accident, vehicle towed"],
  [/\bMVC\b|COLLISION|ACCIDENT|CRASH/, "collision", "Accident"],
  [/STALL/, "stalled", "Stalled or hazard vehicle"],
  [/CLOSURE|CLOSED/, "closure", "Road closure"],
  [/TRAFFIC CONTROL/, "signal", "Traffic light or sign problem"],
  [/HAZARDOUS DRIVER/, "driver", "Unsafe driver reported"],
  [/TRAFFIC COMPLAINT/, "complaint", "Traffic complaint"],
  [/TRAFFIC INCIDENT/, "other", "Traffic incident"],
];
/** A type we haven't seen still shows, under a label that claims nothing. */
const UNKNOWN: [TrafficKind, string] = ["other", "Police traffic report"];

const HEADING: Record<string, string> = {
  E: "eastbound",
  W: "westbound",
  N: "northbound",
  S: "southbound",
};
const CODE = /^(?:H(201|1|2|3)|(MF))([EWNS])$/;

const titleWords = (value: string) =>
  value
    .toLowerCase()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase())
    .replace(/\bPc\b/, "Pearl City")
    .replace(/\bMc([a-z])/g, (_, c: string) => `Mc${c.toUpperCase()}`);

type Freeway = {
  /** "H-1 eastbound". */
  road: string;
  /** For placing it on the freeway: "H1 EB". */
  key: string;
};

function freeway(code: string): Freeway | null {
  const m = code.match(CODE);
  if (!m) return null;
  const name = m[1] ? `H-${m[1]}` : "Moanalua Freeway";
  return {
    road: `${name} ${HEADING[m[3]!]}`,
    key: `${m[1] ? `H${m[1]}` : "MOANALUA FWY"} ${m[3]}B`,
  };
}

/**
 * The police cross-reference for freeways ("H1E PALI OFF", "KUNIA ONTO H1E",
 * "HARANO TUNNEL H3E") as words, plus the form that places it on the map.
 */
export function freewayReference(location: string): { text: string; lookup: string | null } | null {
  const text = location.trim().toUpperCase().replace(/\s+/g, " ");
  const ramp = text.match(/^(.+?) (ONTO|FROM) (\S+)$/);
  if (ramp) {
    const road = freeway(ramp[3]!);
    if (!road) return null;
    const other = titleWords(ramp[1]!);
    return {
      text:
        ramp[2] === "ONTO"
          ? `Ramp from ${other} onto ${road.road}`
          : `Ramp from ${road.road} to ${other}`,
      lookup: `${road.key} / ${ramp[1]}`,
    };
  }
  const words = text.split(" ");
  const trailing = words.length > 1 ? freeway(words[words.length - 1]!) : null;
  if (trailing) {
    const spot = words.slice(0, -1).join(" ");
    return {
      text: `${trailing.road} near ${titleWords(spot)}`,
      lookup: `${trailing.key} / ${spot}`,
    };
  }
  const road = freeway(words[0] ?? "");
  const rest = words.slice(1);
  if (!road || rest.length === 0) return null;
  const exit = rest.join(" ").match(/^(?:[NSEW] )?EXIT ?(\d+[A-Z]?)(?: (.+))?$/);
  if (exit) {
    return {
      text: `${road.road} at exit ${exit[1]}${exit[2] ? ` (${titleWords(exit[2])})` : ""}`,
      lookup: exit[2] ? `${road.key} / ${exit[2] === "PC" ? "PEARL CITY" : exit[2]}` : null,
    };
  }
  const last = rest[rest.length - 1]!;
  const name = rest.slice(0, -1).join(" ");
  const endings: Record<string, (n: string) => string> = {
    OFF: (n) => `at the ${n} off-ramp`,
    ON: (n) => `at the ${n} on-ramp`,
    OP: (n) => `near the ${n} overpass`,
    UP: (n) => `near the ${n} underpass`,
  };
  const ending = endings[last];
  if (name && ending)
    return { text: `${road.road} ${ending(titleWords(name))}`, lookup: `${road.key} / ${name}` };
  return {
    text: `${road.road} near ${titleWords(rest.join(" "))}`,
    lookup: `${road.key} / ${rest.join(" ")}`,
  };
}

/** House and block numbers are dropped: the street is enough, and reports can be at homes. */
const withoutNumber = (address: string) => address.replace(/^\s*\d+[A-Z]?(?:-\d+)?\s+/i, "").trim();

/** Freeway codes left inside a street address: "H1e Fwy" → "H-1 eastbound". */
const spellCodes = (value: string) =>
  value.replace(
    /\b(H(?:201|1|2|3)|MF)([EWNS])\b(?:\s+(?:Fwy|Freeway))?/gi,
    (all, r: string, d: string) => freeway(`${r}${d}`.toUpperCase())?.road ?? all,
  );

export function trafficPlace(address: string, location: string | null): string {
  const reference = (location ? freewayReference(location) : null) ?? freewayReference(address);
  if (reference) return reference.text;
  return spellCodes(hpdPlaceText("x", withoutNumber(address)).replace(/^x (?:on|near) /, ""));
}

const FREEWAY = /\bH-[123]|\bH-201|FREEWAY|\bFWY\b/i;

/** Codes and places people live or get care: never shown as a landmark. */
const NOT_A_LANDMARK =
  /\d|=|\*|^BS\b|\b(APTS?|APARTMENTS?|CONDOS?|HALE|VILLAS?|GARDENS|TERRACE|TOWNHOMES?|HOUSING|RESIDENCES?|SERVICES?|BLDG|CLINIC|SHELTER|VEH|VEHICLE|LANES?|BLOCKED|INTO|CONTACT|SEE|CAD|MR|MRS|MS|TOYOTA|HONDA|NISSAN|FORD|TACOMA|SEDAN|TRUCK|BLK|BLACK|WHI|WHITE|BLU|BLUE|RED|SILVER|GRY|GRAY)\b/;

/** The police's free-text note, when it names a place a driver would know. */
export function landmark(location: string | null): string | undefined {
  if (!location || freewayReference(location)) return undefined;
  const text = location
    .toUpperCase()
    .replace(/^BY /, "")
    .split(/\s*-\s+/)[0]!
    .replace(/\bSC$/, "SHOPPING CENTER")
    .trim();
  if (text.length < 4 || NOT_A_LANDMARK.test(text)) return undefined;
  return titleWords(text).replace(/\b(On|At|Of)\b/g, (w) => w.toLowerCase());
}

export function trafficReports(rows: unknown, nowMs: number, maxAgeMs: number): PlacedInput[] {
  if (!Array.isArray(rows)) return [];
  const out = new Map<string, PlacedInput>();
  for (const raw of rows) {
    if (!raw || typeof raw !== "object") continue;
    const row = raw as Record<string, unknown>;
    const str = (key: string) => {
      const v = row[key];
      return typeof v === "string" && v.trim() ? v.trim() : null;
    };
    const type = str("type")?.toUpperCase();
    const address = str("address");
    const atMs = hpdTimestamp(row["date"], row["time"]);
    if (!type || !address || atMs === null) continue;
    const match = TYPES.find(([pattern]) => pattern.test(type));
    const age = nowMs - atMs;
    if (age < -5 * 60_000 || age > maxAgeMs) continue;
    const location = str("location");
    const place = trafficPlace(address, location);
    const [kind, label] = match ? [match[1], match[2]] : UNKNOWN;
    const id = `${atMs}|${kind}|${place}`;
    out.set(id, {
      id,
      kind,
      label,
      place,
      address,
      location,
      area: str("area"),
      freeway: FREEWAY.test(place),
      atMs,
      ...(kind !== "driver" && kind !== "complaint" && landmark(location)
        ? { near: landmark(location)! }
        : {}),
    });
  }
  return [...out.values()].sort((a, b) => b.atMs - a.atMs);
}
