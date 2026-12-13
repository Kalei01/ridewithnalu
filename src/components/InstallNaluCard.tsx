import { useEffect, useState } from "react";
import { Share, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  INSTALL_DISMISSED_KEY,
  canOfferInstall,
  countVisit,
  isInstalledApp,
  isIosDevice,
  markDismissed,
  readDismissedAt,
} from "@/lib/keep-prompts";

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> };

// Chrome fires beforeinstallprompt once, often before a card mounts: keep it.
let earlyPrompt: InstallPromptEvent | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    earlyPrompt = event as InstallPromptEvent;
  });
}

/**
 * "Add Nalu to your Home Screen", shown from the second visit on, never once
 * installed, and hidden for 14 days after "Not now". iPhones never prompt on
 * their own, so they get the two taps spelled out; Android gets a button.
 */
export function InstallNaluCard() {
  const [mode, setMode] = useState<"ios" | "prompt" | null>(null);
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    if (isInstalledApp()) return;
    const visits = countVisit();
    if (
      !canOfferInstall({
        visits,
        installed: false,
        dismissedAt: readDismissedAt(INSTALL_DISMISSED_KEY),
        now: Date.now(),
      })
    )
      return;

    if (isIosDevice()) {
      setMode("ios");
      return;
    }
    if (earlyPrompt) {
      setPromptEvent(earlyPrompt);
      setMode("prompt");
    }
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
      setMode("prompt");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!mode) return null;

  const dismiss = () => {
    markDismissed(INSTALL_DISMISSED_KEY);
    setMode(null);
  };

  return (
    <section
      aria-label="Add Nalu to your Home Screen"
      className="relative mt-4 rounded-lg border border-primary/30 bg-primary/10 p-4 pr-12"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Not now"
        className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
      >
        <X className="size-4" />
      </button>
      <p className="text-base font-semibold text-foreground">Add Nalu to your Home Screen</p>
      {mode === "ios" ? (
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Tap <Share className="mx-0.5 inline size-4 align-text-bottom text-foreground" aria-label="Share" />{" "}
          at the bottom of Safari, then <span className="font-semibold text-foreground">Add to Home Screen</span>.
          Nalu opens like an app, one tap away.
        </p>
      ) : (
        <>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Open Nalu like an app, one tap away from your Home Screen.
          </p>
          <Button
            type="button"
            className="mt-3 h-11"
            onClick={async () => {
              if (!promptEvent) return;
              await promptEvent.prompt();
              await promptEvent.userChoice.catch(() => undefined);
              setMode(null);
            }}
          >
            Install Nalu
          </Button>
        </>
      )}
    </section>
  );
}
