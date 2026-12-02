import { useEffect, useRef, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { Cookie } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useConsent } from "@/hooks/useConsent";
import { subscribeConsentOpen } from "@/lib/consent";
import { isAnalyticsConfigured } from "@/lib/analytics";

/* The cookie-consent banner. Shown until the visitor decides, and again when
 * they re-open their choice from the Colophon's "Cookie settings" link.
 *
 * Consent must be opt-in and refusing must be as easy as accepting (no dark
 * patterns), so Accept and Reject are equal-weight buttons — Reject is not
 * hidden behind a link or greyed out. Nothing analytics-related runs until
 * "Accept"; the AnalyticsGate reacts to the stored decision.
 *
 * While it is showing it publishes its own height as `--consent-inset`, so the
 * map page's bottom-anchored chrome can lift clear of it. The banner is fixed
 * and the map chrome is absolute inside a different subtree, so nothing else
 * can work out how much room to leave — and on a first visit the banner sat
 * squarely on top of the map name and the opacity panel. */
export const CookieConsentBanner = (): ReactElement | null => {
  const { t } = useTranslation();
  const { consent, grant, deny } = useConsent();
  /* Lets the visitor review their choice after deciding (Colophon action). */
  const [reopened, setReopened] = useState<boolean>(false);

  useEffect(() => subscribeConsentOpen(() => setReopened(true)), []);

  /* Computed before the early returns so the inset effect below can depend on
   * it — hooks cannot sit after a conditional return. */
  const visible = isAnalyticsConfigured() && (consent === null || reopened);

  /* Publish the banner's height as --consent-inset while it is on screen, and
   * clear it on the way out, so the map page's bottom-anchored chrome can lift
   * clear of it.
   *
   * ResizeObserver rather than a one-off measure: the copy wraps to a different
   * number of lines across breakpoints and locales, so a height captured once on
   * mount is wrong as soon as the viewport changes. The cleanup removes the
   * property rather than setting it to 0px, so the `var(--consent-inset, 0px)`
   * fallbacks in the map chrome are what applies once the banner is gone. */
  const cardRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const node = cardRef.current;
    if (!visible || node === null) return undefined;

    const publish = (): void => {
      document.documentElement.style.setProperty(
        "--consent-inset",
        `${Math.ceil(node.getBoundingClientRect().height)}px`,
      );
    };
    publish();

    const observer = new ResizeObserver(publish);
    observer.observe(node);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--consent-inset");
    };
  }, [visible]);

  if (!visible) return null;

  const decide = (choose: () => void): void => {
    choose();
    setReopened(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={t("consent.title")}
      data-testid="cookie-consent"
      ref={cardRef}
      className="fixed inset-x-0 bottom-0 z-[1300] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-md sm:px-0 animate-in slide-in-from-bottom-4 fade-in-0 duration-300"
    >
      <div className="rounded-2xl border bg-background/95 p-4 shadow-2xl backdrop-blur">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Cookie className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">{t("consent.title")}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {t("consent.body")}{" "}
              <Link
                to="/privacy"
                className="font-medium text-foreground underline underline-offset-4 hover:text-primary"
              >
                {t("consent.privacyLink")}
              </Link>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {/* Reject first and equal-weight: refusing must be no harder than accepting. */}
              <Button size="sm" variant="outline" onClick={() => decide(deny)}>
                {t("consent.reject")}
              </Button>
              <Button size="sm" onClick={() => decide(grant)}>
                {t("consent.accept")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookieConsentBanner;
