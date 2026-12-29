import { DevPanel } from "@/components/DevPanel";
import { startAutoUpdate } from "@/lib/app-update";
import { UpgradeSheet } from "@/components/UpgradeSheet";
import { UsagePing } from "@/components/UsagePing";
import { funnelLanding, funnelStep } from "@/lib/funnel";
import { landingStep } from "@/lib/funnel-steps";
import { visitRef } from "@/lib/ref-source";
import { WeeklyStatsSync } from "@/components/WeeklyStatsSync";
import { parseSharedDestination } from "@/lib/share-trip";
import { markLinkTripVisit } from "@/lib/link-trip";
import { EmailPrompt } from "@/components/EmailPrompt";
import { startErrorReporting } from "@/lib/sentry-client";
import { NotificationPrompt } from "@/components/NotificationPrompt";
import { NotificationHelpHost } from "@/components/NotificationHelp";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode, useRef } from "react";

import appCss from "../styles.css?url";
import liquidTitaniumCss from "../liquid-titanium.css?url";
import commuteCardPolishCss from "../commute-card-polish.css?url";
import commuteHomeLookCss from "../commute-home-look.css?url";
import { AuthProvider, useAuth } from "../hooks/use-auth";
import { Toaster } from "../components/ui/sonner";
import { initGoogleAnalytics, trackGooglePageView } from "../lib/google-analytics";
import { onAnalyticsConsentChange } from "../lib/analytics";
import { FirstVisitContext, HomeAbout } from "../components/home/HomeAbout";
import { HomeFirstPaint } from "../components/home/HomeFirstPaint";
import { timeOfDay } from "../lib/time-of-day";
import { useSeason } from "../hooks/use-season";
import { SEASON_OFF_SCRIPT } from "../lib/seasons";
import { RETURNING_VISITOR_SCRIPT, hasSeenWelcome, introductionHidden, markIntroductionShown } from "../lib/welcome-seen";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">The page you're looking for doesn't exist or has been moved.</p>
        <div className="mt-6">
          <Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Go home</Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">Something went wrong on our end. You can try refreshing or head back home.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button onClick={() => { router.invalidate(); reset(); }} className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Try again</button>
          <a href="/" className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent">Go home</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Nalu" },
      { name: "description", content: "Compare Skyline, TheBus, and driving for your Oʻahu commute with Nalu." },
      // Bing Webmaster Tools ownership check (public code; ChatGPT search and Copilot use Bing).
      { name: "msvalidate.01", content: "3204E2994DF114BE6D4A0786A473DDDF" },
      { name: "author", content: "Nalu" },
      { name: "robots", content: "index,follow,max-image-preview:large" },
      { name: "theme-color", content: "#08090B" },
      { name: "apple-mobile-web-app-title", content: "Nalu" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "stylesheet", href: liquidTitaniumCss },
      { rel: "stylesheet", href: commuteCardPolishCss },
      { rel: "stylesheet", href: commuteHomeLookCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: "/icons/nalu-icon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png", sizes: "180x180" },
    ],
    scripts: [{ children: RETURNING_VISITOR_SCRIPT }, { children: SEASON_OFF_SCRIPT }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => startAutoUpdate(), []);
  useEffect(() => {
    void startErrorReporting();
  }, []);
  // Honolulu time of day, for the soft header tint (CSS reads data-tod).
  useEffect(() => {
    const apply = () => document.documentElement.setAttribute("data-tod", timeOfDay());
    apply();
    const id = window.setInterval(apply, 5 * 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  // Seasonal touches: data-season on <html> switches the accent variables.
  const season = useSeason();
  useEffect(() => {
    const root = document.documentElement;
    if (season) {
      root.setAttribute("data-season", season.season.id);
      root.setAttribute("data-season-phase", season.phase);
    } else {
      root.removeAttribute("data-season");
      root.removeAttribute("data-season-phase");
    }
  }, [season]);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppRouteGate />
        <NotificationPrompt />
        <NotificationHelpHost />
        <DevPanel />
        <UpgradeSheet />
        <UsagePing />
        <WeeklyStatsSync />
        <EmailPrompt />
        <Toaster
          position="top-center"
          richColors
          // Keep pop-ups below the iPhone's camera cutout and status bar.
          offset={{ top: "calc(env(safe-area-inset-top) + 12px)" }}
          mobileOffset={{ top: "calc(env(safe-area-inset-top) + 12px)" }}
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}

const PUBLIC_PAGES = new Set(["/welcome", "/install", "/oahu-commute", "/roadwork", "/traffic", "/privacy", "/terms", "/disclaimer", "/how-nalu-works"]);

/** Pages anyone (and any search engine) can read without the app's sign-in check. */
export function isPublicContentPath(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return PUBLIC_PAGES.has(path) || path === "/guides" || path.startsWith("/guides/");
}

function LoadingScreen({ destination }: { destination?: string | null }) {
  // A trip link shows where it is going straight away instead of a blank wait.
  if (destination)
    return (
      <main className="min-h-[100dvh] bg-background text-foreground" aria-label="Loading your trip">
        <div className="mx-auto flex min-h-[100dvh] max-w-5xl items-center justify-center px-5">
          <div className="max-w-sm text-center">
            <p className="text-2xl font-black tracking-tight">Nalu</p>
            <p className="mt-3 text-xs font-semibold text-muted-foreground">To</p>
            <p className="text-xl font-bold">{destination}</p>
            <p className="mt-3 text-sm text-muted-foreground">
              Checking Drive, TheBus and Skyline…
            </p>
          </div>
        </div>
      </main>
    );
  return (
    <main className="min-h-[100dvh] bg-background text-foreground" aria-label="Loading Nalu">
      <div className="mx-auto flex min-h-[100dvh] max-w-5xl items-center justify-center px-5">
        <div className="max-w-sm text-center">
          <p className="text-2xl font-black tracking-tight">Nalu</p>
          <p className="mt-2 text-base text-muted-foreground">
            Drive, TheBus or Skyline: the fastest way across Oʻahu right now, and when to leave.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">Getting things ready…</p>
        </div>
      </div>
    </main>
  );
}

function AppRouteGate() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user, loading } = useAuth();
  // A shared trip link opens the trip itself, not the introduction. Read once,
  // after hydration (the server can't see it): the trip screen removes the
  // link from the address bar right after. The head script hides the
  // introduction for these links until then.
  const [sharedTrip, setSharedTrip] = useState(false);
  const [sharedName, setSharedName] = useState<string | null>(null);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("to")) {
      setSharedTrip(true);
      const shared = parseSharedDestination(window.location.search);
      setSharedName(shared?.name ?? null);
      // Other questions (alerts, email) wait for a later visit; the answer comes first.
      if (shared) markLinkTripVisit();
    }
  }, []);
  // null = not yet read from storage (avoids hydration mismatch)
  const [welcomeSeen, setWelcomeSeen] = useState<boolean | null>(null);

  useEffect(() => {
    const seen = hasSeenWelcome();
    setWelcomeSeen(seen);
    // Recorded here, after reading, because a child's effect would run first.
    if (!seen && pathname === "/" && !introductionHidden()) markIntroductionShown();
  }, [pathname]);

  // Anonymous funnel: the browser says when Nalu was added to a Home Screen.
  useEffect(() => {
    const onInstalled = () => funnelStep("installed");
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);
  const entryPath = useRef<string | null>(pathname);
  // Anonymous funnel: where did this visit land (introduction, guide page or the app)?
  useEffect(() => {
    // Returning to the entry page via the app is navigation, not another landing.
    if (pathname !== entryPath.current) entryPath.current = null;
    if (welcomeSeen === null) return;
    if (pathname === "/traffic") {
      // Entry landings and in-app traffic navigation keep their existing separate tags.
      const entry = entryPath.current === pathname;
      const source = entry ? (visitRef() ?? "direct") : "inapp";
      const tag = `traffic-${source}`.slice(0, 32);
      if (entry) funnelLanding("landed_guide", tag);
      else funnelStep("landed_guide", tag);
    } else if (isPublicContentPath(pathname) || pathname === "/" || !loading) {
      // Since Dec 28, even a first visit to / opens the app, not /welcome.
      funnelLanding(landingStep(pathname));
    }
  }, [pathname, welcomeSeen, loading]);

  useEffect(() => {
    initGoogleAnalytics();
    trackGooglePageView(pathname);
    return onAnalyticsConsentChange(() => {
      initGoogleAnalytics();
      trackGooglePageView(pathname);
    });
  }, [pathname]);

  // Public pages don't depend on sign-in, so they render straight away. On the
  // server the sign-in check never finishes, and gating them sent search
  // engines and AI assistants an empty "Getting things ready" screen.
  if (isPublicContentPath(pathname)) return <Outlet />;

  // A first signed-out visit to "/" is the app itself, with a short "About Nalu" under it, so
  // search engines and new visitors get real text at "/". While the browser hasn't been checked
  // yet (always the case on the server) that text is rendered; the head script swaps it for the
  // loading screen in a returning visitor's browser, so they never see it flash.
  const firstVisit = pathname === "/" && !sharedTrip && !user && welcomeSeen !== true;
  if (firstVisit) {
    return (
      <>
        <div className="nalu-returning-only">
          <LoadingScreen />
        </div>
        <div className="nalu-first-visit-only">
          {welcomeSeen === null || loading ? (
            <>
              <HomeFirstPaint />
              <div className="mx-auto w-full max-w-[680px] px-5 pb-12">
                <HomeAbout />
              </div>
            </>
          ) : (
            // The app shows the same section itself, under Browse only.
            <FirstVisitContext.Provider value={true}>
              <Outlet />
            </FirstVisitContext.Provider>
          )}
        </div>
      </>
    );
  }

  if (loading) return <LoadingScreen destination={sharedName} />;

  return <Outlet />;
}
