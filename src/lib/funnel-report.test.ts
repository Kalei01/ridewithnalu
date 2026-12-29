import { describe, expect, it } from "vitest";
import { summarizeFunnel } from "./funnel-report";

describe("aggregate funnel report", () => {
  it("does not treat traffic navigation as a new landing or guide quick checks as app trips", () => {
    expect(
      summarizeFunnel({
        steps_week: {
          landed_intro: 3,
          landed_guide: 10,
          landed_app: 5,
          trip_tried: 5,
          answer_shown: 4,
        },
        steps_week_by_ref: {
          "traffic-facebook:landed_guide": 3,
          "traffic-inapp:landed_guide": 2,
          "traffic-cta:landed_app": 1,
          "picker-guide-hours-inline:trip_tried": 2,
          "picker-guide-hours-inline:answer_shown": 1,
          "picker-guide-hours:trip_tried": 1,
          "guide-parking:trip_tried": 1,
        },
      }),
    ).toEqual({
      entryLandings: 15,
      guideLandings: 5,
      trafficEntries: 3,
      trafficTaps: 1,
      trafficInApp: 2,
      appTrips: 3,
      appAnswers: 3,
      inlineTrips: 2,
      inlineAnswers: 1,
      guideAppTrips: 2,
    });
  });
  it("returns zero counts for no data", () => {
    expect(Object.values(summarizeFunnel({}))).toEqual(Array(10).fill(0));
  });
});
