/**
 * Whether this phone has already had a Nalu answer, or has been here before. The home page shows
 * its "Free account" section only to those riders: a first-time visitor is asked to try a trip
 * first, not to sign up. Kept in the phone's own storage; nothing is sent anywhere.
 */
import { VISITS_KEY } from "@/lib/keep-prompts";

export const ANSWERED_KEY = "nalu-answered-v1";

export function markAnswerSeen(): void {
  try {
    window.localStorage.setItem(ANSWERED_KEY, "1");
  } catch {
    /* private mode: the section stays hidden, which is the safe default */
  }
}

/** Pure rule: show the account section once an answer has appeared, or from the second visit on. */
export function shouldShowAccountSection(input: {
  answered: boolean;
  visits: number;
}): boolean {
  return input.answered || input.visits >= 2;
}

export function readShowAccountSection(): boolean {
  try {
    return shouldShowAccountSection({
      answered: window.localStorage.getItem(ANSWERED_KEY) === "1",
      visits: Number(window.localStorage.getItem(VISITS_KEY) ?? "0") || 0,
    });
  } catch {
    return false;
  }
}
