import { Link } from "@tanstack/react-router";
import { sourcesParts, type SourcesInput } from "@/lib/sources-line";

/** "Checked 3 min ago · TomTom traffic · TheBus & Skyline timetables · How Nalu works". Quiet by design. */
export function SourcesLine({ className = "", ...input }: SourcesInput & { className?: string }) {
  return (
    <p className={`text-xs leading-5 text-muted-foreground ${className}`}>
      {sourcesParts(input).join(" · ")} ·{" "}
      <Link
        to="/how-nalu-works"
        className="inline-flex min-h-6 items-center underline underline-offset-2 hover:text-foreground"
      >
        How Nalu works
      </Link>
    </p>
  );
}
