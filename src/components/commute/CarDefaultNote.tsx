import { Car } from "lucide-react";

/**
 * Shown at the top of the answer for a trip opened from a link, where Nalu
 * assumed a car without asking. One tap plans it without a car.
 */
export function CarDefaultNote({ onNoCar }: { onNoCar: () => void }) {
  return (
    <p className="mt-3 flex min-h-11 flex-wrap items-center gap-x-1 text-sm text-muted-foreground">
      <Car aria-hidden="true" className="size-4 shrink-0 text-recommended" />
      <span>Planned with a car.</span>
      <button
        type="button"
        onClick={onNoCar}
        className="inline-flex min-h-11 items-center px-1 font-semibold text-foreground underline underline-offset-4 active:text-recommended"
      >
        No car? Plan by bus &amp; Skyline
      </button>
    </p>
  );
}
