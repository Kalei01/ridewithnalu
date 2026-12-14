// Read-only: compares the stops the server-side finder resolves against the phone's original inline lookups.
import { createClient } from "@supabase/supabase-js";
import { createTripStopFinder } from "../../src/lib/trip-stops.ts";
import { readFileSync } from "node:fs";
const env = Object.fromEntries(
  readFileSync(new URL("../../.env", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]),
);
const url = env.VITE_SUPABASE_URL,
  key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
const isNew = key.startsWith("sb_publishable_");
// The phone's client.
const phone = createClient(url, key, { auth: { persistSession: false } });
// The server's client (transit-plan.server.ts plannerClient): same key, header handling for new keys.
const server = createClient(url, key, {
  global: {
    fetch: (i, init) => {
      const h = new Headers(init?.headers);
      if (isNew && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
      h.set("apikey", key);
      return fetch(i, { ...init, headers: h });
    },
  },
  auth: { persistSession: false },
});
// The phone's original findTripStops (before this change).
async function phoneStops(o, d) {
  const [station, arriving, boarding] = await Promise.all([
    phone.rpc("nearest_stop", { p_lat: o.lat, p_lon: o.lon, p_rail_only: true }),
    phone.rpc("directional_dest_stop", { p_lat: d.lat, p_lon: d.lon, p_toward_rail: false }),
    phone.rpc("directional_dest_stop", { p_lat: d.lat, p_lon: d.lon, p_toward_rail: true }),
  ]);
  return { rail: station.data?.[0], out: arriving.data?.[0], back: boarding.data?.[0] };
}
const serverFinder = createTripStopFinder((n, a) => server.rpc(n, a));
const starts = {
  Kapolei: [21.3358, -158.0582],
  "Ewa Beach TC": [21.315235, -158.011918],
  Airport: null,
  Waipahu: [21.384941, -158.004413],
  Mililani: [21.453461, -158.007639],
  "UH Manoa": null,
};
const dests = { Downtown: null, Waikiki: null, "Ala Moana": null };
// Constants from the app's destinations list.
const src = readFileSync(
  new URL("../../src/components/guides/destinations.ts", import.meta.url),
  "utf8",
);
const grab = (name) => {
  const m = src.match(new RegExp(`${name}[^]*?lat:\\s*(-?[\\d.]+)[^]*?lon:\\s*(-?[\\d.]+)`));
  return [Number(m[1]), Number(m[2])];
};
starts.Airport = grab("HNL_AIRPORT");
starts["UH Manoa"] = grab("UH_MANOA");
dests.Downtown = grab("DOWNTOWN");
dests.Waikiki = grab("WAIKIKI");
dests["Ala Moana"] = grab("ALA_MOANA");
let same = 0,
  total = 0;
for (const [sn, s] of Object.entries(starts))
  for (const [dn, d] of Object.entries(dests)) {
    const o = { lat: s[0], lon: s[1] },
      t = { lat: d[0], lon: d[1] };
    const [a, b] = await Promise.all([phoneStops(o, t), serverFinder.find(o, t)]);
    const row = (x) =>
      [
        x.rail?.stop_id,
        x.out?.stop_id,
        x.back?.stop_id,
        x.rail?.distance_m,
        x.out?.distance_m,
      ].join("/");
    const ok = JSON.stringify(a) === JSON.stringify(b);
    total++;
    if (ok) same++;
    console.log(
      `${ok ? "SAME" : "DIFF"}  ${sn.padEnd(13)} -> ${dn.padEnd(10)} rail ${a.rail?.stop_id} out ${a.out?.stop_id} back ${a.back?.stop_id}${ok ? "" : "  server: " + row(b)}`,
    );
  }
console.log(`${same}/${total} identical`);
