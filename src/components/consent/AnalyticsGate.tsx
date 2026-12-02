import { useEffect } from "react";

import { useConsent } from "@/hooks/useConsent";
import { loadAnalytics, disableAnalytics } from "@/lib/analytics";

/* Side-effect-only bridge between the stored consent decision and Google
 * Analytics. Renders nothing. Kept separate from the banner so the loading
 * behaviour is driven purely by the persisted value — a returning visitor who
 * accepted before gets GA loaded on mount without ever seeing the banner, and a
 * withdrawal (denied) tears it down. Mount it under <ClientOnly>. */
export const AnalyticsGate = (): null => {
  const { consent } = useConsent();

  useEffect(() => {
    if (consent === "granted") loadAnalytics();
    else if (consent === "denied") disableAnalytics();
    /* consent === null: undecided, do nothing until the visitor chooses. */
  }, [consent]);

  return null;
};

export default AnalyticsGate;
