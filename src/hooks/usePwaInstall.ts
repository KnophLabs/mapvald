import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/* Running as an installed app (Android/desktop display-mode, or iOS Safari).
 * Exported so the landing route can redirect standalone visitors to /app. */
export const detectStandalone = (): boolean => {
  if (typeof window === "undefined") return false;
  const displayMode = window.matchMedia?.("(display-mode: standalone)").matches;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(displayMode || iosStandalone);
};

/* iOS Safari has no beforeinstallprompt — install is manual via the Share menu. */
const detectIos = (): boolean => {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  return /iPhone|iPad|iPod/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
};

export interface PwaInstall {
  /* A native install prompt is available (Chromium fired beforeinstallprompt). */
  canInstall: boolean;
  /* Already running as an installed app. */
  isStandalone: boolean;
  /* iOS Safari — show manual "Add to Home Screen" instructions. */
  isIos: boolean;
  /* The app was installed during this session (appinstalled fired). */
  installed: boolean;
  /* Triggers the native prompt; returns the outcome (or "unavailable"). */
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">;
}

/* Single source of PWA install state, shared by the install toast and the
 * landing-page install section. Client-only: SSR renders the not-installable
 * state and the real values fill in after mount. */
export const usePwaInstall = (): PwaInstall => {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(false);
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [isIos, setIsIos] = useState<boolean>(false);

  useEffect(() => {
    setIsStandalone(detectStandalone());
    setIsIos(detectIos());

    const onBeforeInstall = (event: Event): void => {
      /* Stash the event so we can trigger the prompt on a user gesture later. */
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = (): void => {
      setInstalled(true);
      setDeferred(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall as EventListener);
    window.addEventListener("appinstalled", onInstalled);
    return (): void => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall as EventListener);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const promptInstall = async (): Promise<"accepted" | "dismissed" | "unavailable"> => {
    if (!deferred) return "unavailable";
    try {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      return choice.outcome;
    } catch {
      return "dismissed";
    } finally {
      setDeferred(null);
    }
  };

  return {
    canInstall: deferred !== null && !installed && !isStandalone,
    isStandalone,
    isIos,
    installed,
    promptInstall,
  };
};
