import { describe, expect, it } from "vitest";
import { LIVE_SAMPLE_SHOW_MS, type LiveSample } from "./live-sample";
import { PICKER_REF_PREFIX, handoffKey, isPickerRef, readHandoff, saveHandoff, showPickerPreview } from "./picker-handoff";

const FROM = { lat: 21.3359, lon: -158.0583 };
const TO = { lat: 21.308645, lon: -157.861772 };
const NOW = 1_800_000_000_000;

const sample = (checkedAt = NOW - 4 * 60_000): LiveSample => ({
  checkedAt,
  from: "Kapolei",
  to: "Downtown Honolulu",
  rows: [
    { key: "drive", minutes: 41, empty: null },
    { key: "skyline", minutes: 38, empty: null },
    { key: "bus", minutes: null, empty: "none" },
  ],
  pick: "skyline",
  reason: "Skyline is faster.",
  driveSource: "tomtom",
});

function memory() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

describe("picker handoff", () => {
  it("returns the picker's answer for the same pair, with its own check time", () => {
    const store = memory();
    saveHandoff(FROM, TO, sample(), store);
    expect(readHandoff(FROM, TO, NOW, store)).toEqual(sample());
  });

  it("is hidden once the check is older than 15 minutes, and forgotten", () => {
    const store = memory();
    saveHandoff(FROM, TO, sample(NOW - LIVE_SAMPLE_SHOW_MS - 1), store);
    expect(readHandoff(FROM, TO, NOW, store)).toBeNull();
    expect(store.data.size).toBe(0);
  });

  it("is still shown at exactly 15 minutes", () => {
    const store = memory();
    saveHandoff(FROM, TO, sample(NOW - LIVE_SAMPLE_SHOW_MS), store);
    expect(readHandoff(FROM, TO, NOW, store)).not.toBeNull();
  });

  it("never serves another pair's answer", () => {
    const store = memory();
    saveHandoff(FROM, TO, sample(), store);
    expect(readHandoff(FROM, { lat: 21.286, lon: -157.83 }, NOW, store)).toBeNull();
    expect(readHandoff({ lat: 21.4, lon: -158.0 }, TO, NOW, store)).toBeNull();
  });

  it("rejects a stored answer filed under the wrong pair or with a broken shape", () => {
    const store = memory();
    const other = { lat: 21.28, lon: -157.83 };
    store.setItem(
      handoffKey(FROM, TO),
      JSON.stringify({ v: 1, from: FROM, to: other, sample: sample() }),
    );
    expect(readHandoff(FROM, TO, NOW, store)).toBeNull();
    store.setItem(
      handoffKey(FROM, TO),
      JSON.stringify({ v: 1, from: FROM, to: TO, sample: { rows: 1 } }),
    );
    expect(readHandoff(FROM, TO, NOW, store)).toBeNull();
    store.setItem(handoffKey(FROM, TO), "not json");
    expect(readHandoff(FROM, TO, NOW, store)).toBeNull();
  });

  it("does nothing when storage is unavailable", () => {
    expect(() => saveHandoff(FROM, TO, sample(), null)).not.toThrow();
    expect(readHandoff(FROM, TO, NOW, null)).toBeNull();
  });
});

describe("showPickerPreview", () => {
  const base = {
    sample: sample(),
    samePair: true,
    arriveBy: false,
    underWay: false,
    appChecking: true,
    nowMs: NOW,
  };
  it("shows for a Leave now trip of the same pair while the app is checking", () => {
    expect(showPickerPreview(base)).toBe(true);
  });
  it("never shows on an Arrive By trip", () => {
    expect(showPickerPreview({ ...base, arriveBy: true })).toBe(false);
  });
  it("hides when the app has answered, another pair, a trip under way, or past 15 minutes", () => {
    expect(showPickerPreview({ ...base, appChecking: false })).toBe(false);
    expect(showPickerPreview({ ...base, samePair: false })).toBe(false);
    expect(showPickerPreview({ ...base, underWay: true })).toBe(false);
    expect(showPickerPreview({ ...base, sample: sample(NOW - LIVE_SAMPLE_SHOW_MS - 1) })).toBe(
      false,
    );
  });
});

describe("picker ref tags", () => {
  it("recognises picker refs, including the inline variants, and nothing else", () => {
    expect(PICKER_REF_PREFIX).toBe("picker-");
    for (const ref of ["picker-home", "picker-guide-hours", "picker-guide-parking-inline"])
      expect(isPickerRef(ref)).toBe(true);
    for (const ref of ["", "home", "guide-picker-x", "Picker-home", null, undefined])
      expect(isPickerRef(ref)).toBe(false);
  });
});
