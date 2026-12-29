/**
 * Anonymous visitor-funnel counting (proposal P-1). Each step is counted at
 * most once per phone per day, by sending only the step name and the phone's
 * first link tag. No phone id leaves the browser for this. Automated visitors
 * are skipped, and a failure never reaches the rider.
 */
import { honoluluDateKey } from "@/lib/commute-formatting";
import { isAutomatedVisitor } from "@/lib/automated-visitor";
import { captureRef, visitRef } from "@/lib/ref-source";
import { recordFunnelStep } from "@/lib/funnel.functions";
import { markAnswerSeen } from "@/lib/answer-seen";
import { answerSpeedStep, type FunnelStep } from "@/lib/funnel-steps";

const KEY = "nalu-funnel-day-v1";
const OWNER_KEY = "nalu-owner-device-v1";

type Seen = { day: string; steps: string[] };

function readSeen(day: string): Seen {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Seen | null;
    if (parsed && parsed.day === day && Array.isArray(parsed.steps)) return parsed;
  } catch {
    /* private mode or bad data: start fresh */
  }
  return { day, steps: [] };
}

/**
 * Counts `step` once for this phone today. Safe to call from anywhere in the browser.
 * `tag` counts the step under its own link tag (the picker's in-page answers) instead of the
 * visit's; it is once a day per step and tag, so it never uses up the app's own count.
 */
export function funnelStep(step: FunnelStep, tag?: string): boolean {
  if (typeof window === "undefined") return false;
  if (step === "answer_shown") markAnswerSeen();
  try {
    if (isAutomatedVisitor({ userAgent: navigator.userAgent, webdriver: navigator.webdriver }))
      return false;
    if (window.localStorage.getItem(OWNER_KEY) === "1") return false;
    const day = honoluluDateKey(new Date());
    const seen = readSeen(day);
    const once = tag ? `${step}@${tag}` : step;
    if (seen.steps.includes(once)) return false;
    seen.steps.push(once);
    window.localStorage.setItem(KEY, JSON.stringify(seen));
    // This visit's tag first (guide -> app keeps the same tag), else the phone's first tag.
    const ref = tag ?? visitRef() ?? captureRef();
    void recordFunnelStep({ data: { step, ...(ref ? { ref } : {}) } }).catch(() => undefined);
    return true;
  } catch {
    /* counting never gets in the way */
    return false;
  }
}

/** Where the rider landed first today: only the first landing of the day counts. */
export function funnelLanding(step: FunnelStep, tag?: string) {
  try {
    const seen = readSeen(honoluluDateKey(new Date()));
    if (seen.steps.some((s) => s.startsWith("landed_"))) return;
  } catch {
    /* fall through to the normal once-a-day check */
  }
  funnelStep(step, tag);
}

/** Counts that an answer appeared, and how quickly (under 5 s, 5-10 s, over 10 s). */
export function funnelAnswer(seconds: number) {
  // Match the daily answer count: a phone’s first app answer contributes exactly one bucket.
  if (funnelStep("answer_shown")) funnelStep(answerSpeedStep(seconds));
}
