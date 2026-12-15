import { Link } from "@tanstack/react-router";
import { sourcesParts, type SourcesInput } from "@/lib/sources-line";

/** "Checked 3 min ago · TomTom traffic · TheBus & Skyline timetables · How Nalu works". Quiet by design. */
export function SourcesLine({
  className = "",
  lead,
  showLink = true,
  ...input
}: SourcesInput & {
  className?: string;
  /** A sentence to say first, so the whole caption reads as one line of text. */
  lead?: string;
  /** False where the page's More block already links "How Nalu works". */
  showLink?: boolean;
}) {
  return (
    <p className={`text-xs leading-5 text-muted-foreground ${className}`}>
      {lead ? `${lead} ` : ""}
      {sourcesParts(input).join(" · ")}
      {showLink ? (
        <>
          {" "}
          ·{" "}
          <Link
            to="/how-nalu-works"
            className="inline-flex min-h-6 items-center underline underline-offset-2 hover:text-foreground"
          >
            How Nalu works
          </Link>
        </>
      ) : null}
    </p>
  );
}
