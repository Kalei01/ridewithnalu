import { Link } from "@tanstack/react-router";
import { markWelcomeSeen } from "@/lib/welcome-seen";
import { ShareExperienceLink } from "@/components/TellNalu";

/** `onOpen` lets the introduction on "/" switch to the app in place. */
export function LegalFooter({
  onOpen,
  more = false,
}: {
  onOpen?: (() => void) | undefined;
  /** True when the page already has a More block (share, how it works, plan my trip live there once). */
  more?: boolean;
} = {}) {
  return (
    <footer className="mt-8 border-t border-white/8 pt-5 text-xs text-muted-foreground">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold text-foreground">Nalu</p>
          <p className="mt-1">Built for Oʻahu commuters.</p>
        </div>
        <nav aria-label="Legal" className="flex flex-wrap gap-x-2 gap-y-1">
          <Link to="/privacy" className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 hover:text-foreground">Privacy</Link>
          <Link to="/terms" className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 hover:text-foreground">Terms</Link>
          <Link to="/disclaimer" className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 hover:text-foreground">Disclaimer</Link>
          <Link to="/oahu-commute" className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 hover:text-foreground">Oʻahu commute guide</Link>
          {!more && (
            <Link to="/how-nalu-works" className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 hover:text-foreground">How Nalu works</Link>
          )}
          <Link to="/guides" className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 hover:text-foreground">Guides</Link>
          <Link to="/traffic" className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 hover:text-foreground">Traffic now</Link>
          <Link to="/roadwork" className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 hover:text-foreground">Roadwork</Link>
          {!more && (
            <>
          <Link
            to="/"
            onClick={() => {
              markWelcomeSeen();
              onOpen?.();
            }}
            className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 hover:text-foreground"
          >
            Plan my trip
          </Link>
          <ShareExperienceLink className="px-2" />
            </>
          )}
        </nav>
      </div>
      <p className="mt-4 border-t border-white/8 pt-4">© 2026 Nalu. Information is provided for general commute planning purposes.</p>
    </footer>
  );
}
