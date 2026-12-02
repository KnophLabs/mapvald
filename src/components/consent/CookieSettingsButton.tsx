import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";
import { openConsentSettings } from "@/lib/consent";
import { isAnalyticsConfigured } from "@/lib/analytics";

/* "Cookie settings" link that re-opens the consent banner so a visitor can
 * withdraw or change their choice at any time — a GDPR requirement (consent must
 * be as easy to withdraw as to give). Lives beside the Colophon in both the
 * landing footer and the app tray, the two places the imprint appears.
 *
 * Renders nothing when analytics isn't configured, so it never advertises a
 * setting that does nothing. */
interface CookieSettingsButtonProps {
  className?: string;
  /* Run before the banner is asked to reopen. The app tray needs this: the tray
   * is a Radix Sheet at z-[2000]/z-[2001] while the banner sits at z-[1300], so
   * reopening from inside an open tray puts the banner *behind* the overlay
   * where it is both invisible and unclickable. The tray passes its close
   * handler here. */
  onActivate?: () => void;
}

export const CookieSettingsButton = ({
  className,
  onActivate,
}: CookieSettingsButtonProps): ReactElement | null => {
  const { t } = useTranslation();

  if (!isAnalyticsConfigured()) return null;

  const handleClick = (): void => {
    onActivate?.();
    openConsentSettings();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        "text-xs text-muted-foreground/80 underline-offset-4 transition-colors hover:text-foreground hover:underline",
        className,
      )}
    >
      {t("consent.manage")}
    </button>
  );
};

export default CookieSettingsButton;
