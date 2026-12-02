import { useEffect, useState } from "react";

/* Namespaced like the app's other browser keys (mapvald.theme,
 * mapvald.consent.*). Exported so tests can assert against the real strings
 * rather than re-typing them. */
export const OPACITY_KEY = "mapvald.overlayOpacity";
export const VISIBLE_KEY = "mapvald.overlayVisible";

const DEFAULT_OPACITY = 0.75;

interface UseMapPreferences {
  /* 0..1. */
  opacity: number;
  setOpacity: (value: number) => void;
  overlayVisible: boolean;
  setOverlayVisible: (value: boolean | ((previous: boolean) => boolean)) => void;
}

/* How the overlay is being viewed — its opacity, and whether it is drawn at all.
 *
 * Both persist across reloads because they are working preferences rather than
 * per-map settings: someone who has settled on 40% to read the base map through
 * their chart wants that again next time, on whatever map they open.
 *
 * Read lazily in the initialiser rather than in an effect, so the first paint is
 * already at the stored value — an effect would render 75% and then jump. */
export const useMapPreferences = (): UseMapPreferences => {
  const [opacity, setOpacity] = useState<number>(() => {
    if (typeof window === "undefined") return DEFAULT_OPACITY;
    const raw = window.localStorage.getItem(OPACITY_KEY);
    const parsed = raw !== null ? Number(raw) : NaN;
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= 1 ? parsed : DEFAULT_OPACITY;
  });

  const [overlayVisible, setOverlayVisible] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    /* Anything but an explicit "0" means visible, so a corrupted value fails
     * towards showing the map the user just opened. */
    return window.localStorage.getItem(VISIBLE_KEY) !== "0";
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(OPACITY_KEY, String(opacity));
  }, [opacity]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(VISIBLE_KEY, overlayVisible ? "1" : "0");
  }, [overlayVisible]);

  return { opacity, setOpacity, overlayVisible, setOverlayVisible };
};
