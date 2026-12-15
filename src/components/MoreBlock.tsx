import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronRight, Info, Scale } from "lucide-react";
import { RiderNote } from "@/components/RiderNote";
import { ShareNalu } from "@/components/ShareNalu";
import { ShareExperienceLink } from "@/components/TellNalu";

/**
 * Everything secondary on a public page, once, in one calm block at the end: a rider's words, then
 * four quiet rows (share Nalu, share your experience, how Nalu works, compare with Google Maps).
 * No other element on the page repeats these. Privacy stays in the page footer's legal links.
 */
const ROW =
  "flex min-h-12 w-full items-center gap-3 px-4 text-left text-base font-semibold text-foreground/90 transition-colors hover:bg-white/[0.04] active:bg-white/[0.06] motion-reduce:transition-none";

function LinkRow({ to, icon, children }: { to: string; icon: React.ReactNode; children: string }) {
  return (
    <Link to={to} className={ROW}>
      {icon}
      <span className="flex-1">{children}</span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" aria-hidden="true" />
    </Link>
  );
}

export function MoreBlock({
  className = "",
  cardClass = "nh-card",
}: {
  className?: string;
  cardClass?: string;
}) {
  const icon = "size-4 shrink-0 text-muted-foreground";
  const path = useRouterState({ select: (state) => state.location.pathname });
  const COMPARE = "/guides/nalu-vs-google-maps";
  return (
    <section aria-label="More about Nalu" className={className}>
      <RiderNote />
      <div className={`${cardClass} mt-3 divide-y divide-white/[0.07] overflow-hidden`}>
        <ShareNalu unstyled className={ROW} />
        <ShareExperienceLink unstyled className={ROW} />
        <LinkRow to="/how-nalu-works" icon={<Info className={icon} aria-hidden="true" />}>
          How Nalu works
        </LinkRow>
        {path === COMPARE ? null : (
          <LinkRow to={COMPARE} icon={<Scale className={icon} aria-hidden="true" />}>
            Compare with Google Maps
          </LinkRow>
        )}
      </div>
    </section>
  );
}
