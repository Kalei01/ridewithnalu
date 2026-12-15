import { ShareButton } from "@/components/ShareButton";
import { shareUrl } from "@/lib/share-trip";

/**
 * "Tell a friend": opens the phone's share sheet with a plain description of Nalu and the
 * link tagged ref=share, so the weekly channel count shows how many visitors friends sent.
 */
export const SHARE_NALU_TEXT =
  "Nalu tells you if it's faster to drive, take TheBus or ride Skyline on Oʻahu, and when to leave. Free, no account needed.";

export function ShareNalu({
  className = "",
  unstyled = false,
}: {
  className?: string;
  unstyled?: boolean;
}) {
  return (
    <ShareButton
      label="Share Nalu with a friend"
      text={SHARE_NALU_TEXT}
      url={shareUrl(null)}
      className={className}
      unstyled={unstyled}
    />
  );
}
