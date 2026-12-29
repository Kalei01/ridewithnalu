/** Report anonymous aggregate events separately; these are not matched individual journeys. */
export function summarizeFunnel(input: {
  steps_week?: Record<string, number>;
  steps_week_by_ref?: Record<string, number>;
}) {
  const steps = input.steps_week ?? {};
  const refs = input.steps_week_by_ref ?? {};
  const count = (step: string) => Number(steps[step] ?? 0);
  const sum = (match: (key: string) => boolean) =>
    Object.entries(refs).reduce((n, [key, value]) => n + (match(key) ? Number(value) : 0), 0);
  const inline = (step: string) =>
    sum((key) => /^picker-/.test(key) && key.endsWith(`-inline:${step}`));
  const inlineTrips = inline("trip_tried");
  const inlineAnswers = inline("answer_shown");
  const trafficTaps = Number(refs["traffic-cta:landed_app"] ?? 0);
  const trafficInApp = Number(refs["traffic-inapp:landed_guide"] ?? 0);
  const trafficEntries = sum(
    (key) =>
      key.startsWith("traffic-") &&
      key !== "traffic-inapp:landed_guide" &&
      key.endsWith(":landed_guide"),
  );
  return {
    entryLandings: Math.max(
      0,
      count("landed_intro") +
        count("landed_guide") +
        count("landed_app") -
        trafficTaps -
        trafficInApp,
    ),
    guideLandings: Math.max(0, count("landed_guide") - trafficEntries - trafficInApp),
    trafficEntries,
    trafficTaps,
    trafficInApp,
    appTrips: Math.max(0, count("trip_tried") - inlineTrips),
    appAnswers: Math.max(0, count("answer_shown") - inlineAnswers),
    inlineTrips,
    inlineAnswers,
    guideAppTrips: sum(
      (key) =>
        /^(picker-)?guide/.test(key) &&
        key.endsWith(":trip_tried") &&
        !key.endsWith("-inline:trip_tried"),
    ),
  };
}
