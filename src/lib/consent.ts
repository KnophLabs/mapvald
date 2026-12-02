/* Analytics cookie-consent state — the single source of truth for whether the
 * visitor has opted in to Google Analytics.
 *
 * Norway (EEA) applies the GDPR and the ePrivacy/cookie rules (ekomloven), so
 * GA — which is not strictly necessary and sets cookies + processes personal
 * data — may only run after *prior, opt-in* consent. This module stores that
 * decision and lets the rest of the app react to it; nothing here loads GA. The
 * gate in src/components/consent wires a "granted" value to the loader.
 *
 * Storage, not a cookie: the choice never needs to reach the server, and a
 * localStorage value keeps SSR output identical for everyone (no per-request
 * banner state to hydrate against). The banner itself is client-only. */

export type ConsentValue = "granted" | "denied";

/* Namespaced to match the app's other keys (mapvald.locale, mapvald.install.*). */
export const CONSENT_KEY = "mapvald.consent.analytics";

/* Fired in-tab when the value changes, so the banner and the analytics gate
 * update immediately; the native "storage" event only fires in *other* tabs. */
const CHANGE_EVENT = "mapvald:consent-change";
/* Fired when the user asks to review their choice again (the Colophon's
 * "Cookie settings" action) — re-opens the banner even after a decision. */
const OPEN_EVENT = "mapvald:consent-open";

const hasWindow = (): boolean => typeof window !== "undefined";

/* Session fallback for when localStorage throws (private mode, blocked storage,
 * quota). Without it getConsent() would keep reporting "undecided" after a
 * choice was made, so the banner could never be dismissed and the visitor would
 * be trapped re-answering it — and a "denied" click would never reach the gate.
 * Only consulted when storage actually fails; localStorage stays the truth
 * whenever it is readable, so a clear-from-another-tab still wins. */
let sessionConsent: ConsentValue | null = null;
/* Set once a write has failed. Reading and writing can fail independently —
 * Safari's private mode has historically allowed getItem while setItem throws —
 * and in that state the stored value can never reflect this session's decision,
 * so consulting it would resurrect a stale answer (or null) and re-prompt. From
 * the first failed write on, the in-memory value is the truth for this tab. */
let storageWriteFailed = false;

/* The stored decision, or null when the visitor hasn't chosen yet. */
export const getConsent = (): ConsentValue | null => {
  if (!hasWindow()) return null;
  if (storageWriteFailed) return sessionConsent;
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    return raw === "granted" || raw === "denied" ? raw : null;
  } catch {
    return sessionConsent;
  }
};

/* Record a decision and notify listeners in this tab. */
export const setConsent = (value: ConsentValue): void => {
  if (!hasWindow()) return;
  sessionConsent = value;
  try {
    window.localStorage.setItem(CONSENT_KEY, value);
  } catch {
    /* Not persisted across reloads, but this session honours the choice. */
    storageWriteFailed = true;
  }
  window.dispatchEvent(new CustomEvent<ConsentValue>(CHANGE_EVENT, { detail: value }));
};

/* Subscribe to consent changes (this tab via CHANGE_EVENT, other tabs via the
 * native storage event). Returns an unsubscribe fn; a no-op on the server. */
export const subscribeConsent = (listener: () => void): (() => void) => {
  if (!hasWindow()) return () => {};
  const onChange = (): void => listener();
  const onStorage = (e: StorageEvent): void => {
    if (e.key === CONSENT_KEY) listener();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
};

/* Ask the banner to reappear so the visitor can change their mind. */
export const openConsentSettings = (): void => {
  if (!hasWindow()) return;
  window.dispatchEvent(new Event(OPEN_EVENT));
};

export const subscribeConsentOpen = (listener: () => void): (() => void) => {
  if (!hasWindow()) return () => {};
  const onOpen = (): void => listener();
  window.addEventListener(OPEN_EVENT, onOpen);
  return () => window.removeEventListener(OPEN_EVENT, onOpen);
};
