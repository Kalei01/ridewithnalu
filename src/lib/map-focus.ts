/** The traffic banner asks the Browse map to show a report by its ID. */
export const FOCUS_EVENT = "nalu-focus-report";

/** The map cancels the event only if it can display the report. Otherwise follow the list link. */
export function focusTrafficReport(id: string): boolean {
  return !window.dispatchEvent(new CustomEvent(FOCUS_EVENT, { detail: { id }, cancelable: true }));
}
