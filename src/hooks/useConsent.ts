import { useSyncExternalStore } from "react";

import { getConsent, setConsent, subscribeConsent, type ConsentValue } from "@/lib/consent";

interface UseConsent {
  /* "granted" | "denied" | null (undecided). */
  consent: ConsentValue | null;
  grant: () => void;
  deny: () => void;
}

/* React binding for the analytics consent store. useSyncExternalStore keeps the
 * component in step with cross-tab and in-tab changes; the server snapshot is
 * always null (undecided) because the banner renders client-only, so there's
 * nothing to hydrate against. */
export const useConsent = (): UseConsent => {
  const consent = useSyncExternalStore(subscribeConsent, getConsent, () => null);
  return {
    consent,
    grant: () => setConsent("granted"),
    deny: () => setConsent("denied"),
  };
};
