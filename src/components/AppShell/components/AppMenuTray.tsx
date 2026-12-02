import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Map, MapPin, Settings } from "lucide-react";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Wordmark } from "@/components/Wordmark";
import { LegendDivider } from "@/components/LegendDivider";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageToggle } from "@/components/LanguageToggle";
import { CreatorLine, VersionStamp } from "@/components/Colophon";
import { CookieSettingsButton } from "@/components/consent";
import { TrayNavRow } from "./TrayNavRow";
import { TraySection } from "./TraySection";
import { referenceLinks } from "../AppShell.constants";

interface AppMenuTrayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /* The path of the route currently rendering, so the matching row is marked. */
  pathname: string;
}

/* The menu tray: the app's only navigation at every width.
 *
 * It carries what the bar no longer does — the routes, the preferences and the
 * imprint. That last part is not decoration: the installed PWA redirects "/"
 * straight to the map, so its users never see the site footer, and the tray is
 * the sole route to the Terms and Privacy pages.
 *
 * Styled from the welcome page's own furniture rather than inventing tray
 * styling: the wordmark lockup, the topo ground and hero glow, hero-treatment
 * section eyebrows and the gold legend divider. */
export const AppMenuTray = ({ open, onOpenChange, pathname }: AppMenuTrayProps): ReactElement => {
  const { t } = useTranslation();

  const close = (): void => onOpenChange(false);

  const navLinks: ReadonlyArray<{
    to: string;
    labelKey: string;
    Icon: typeof MapPin;
  }> = [
    { to: "/app", labelKey: "nav.app", Icon: MapPin },
    { to: "/dashboard", labelKey: "nav.library", Icon: Map },
    { to: "/settings", labelKey: "nav.settings", Icon: Settings },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        id="AppMenuTray"
        data-testid="app-menu-tray"
        /* Radix warns unless a Dialog is described or opts out explicitly. The
           tray is a menu: its title names it and every row is self-describing,
           so a description would be noise read out before the navigation. */
        aria-describedby={undefined}
        /* topo-bg sets the radial washes as a background-image, so the sheet's
           own colour has to come from a background-color utility — the
           `background` shorthand would reset them to none. */
        className="topo-bg flex w-[min(360px,85%)] flex-col bg-background"
      >
        {/* Radix requires a title on its Dialog. Names the tray as a whole; the
            navs inside carry their own labels. */}
        <SheetTitle className="sr-only">{t("nav.menuTitle")}</SheetTitle>

        {/* The hero's ground and glow, so the tray reads as the welcome page. */}
        <span
          aria-hidden="true"
          className="topo-lines pointer-events-none absolute inset-0 opacity-40"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-primary/10 blur-3xl"
        />

        <div className="relative flex items-center">
          <Wordmark size={28} />
        </div>

        {/* Scroll the contents, not the sheet, so the lockup stays pinned when
            the tray overflows (landscape phones). The negative margin cancels
            the sheet's padding so the scrollbar sits flush to the edge; pr-6
            gives the content its padding back. */}
        <div className="scrollbar-slim relative -mr-6 flex min-h-0 flex-1 flex-col overflow-y-auto pr-6">
          <nav aria-label={t("nav.mainLabel")} className="flex flex-col gap-0.5">
            {navLinks.map(({ to, labelKey, Icon }) => (
              <TrayNavRow
                key={to}
                to={to}
                label={t(labelKey)}
                Icon={Icon}
                active={pathname === to}
                onClick={close}
                data-testid={`tray-nav-${to.slice(1)}`}
              />
            ))}
          </nav>

          <TraySection title={t("nav.sectionPreferences")}>
            <div className="flex flex-col">
              <div className="flex min-h-11 items-center justify-between gap-3 px-3">
                <span className="text-[0.9375rem] text-foreground/80">{t("theme.label")}</span>
                <ThemeToggle id="TrayThemeToggle" />
              </div>
              <div className="flex min-h-11 items-center justify-between gap-3 px-3">
                <span className="text-[0.9375rem] text-foreground/80">{t("language")}</span>
                <LanguageToggle id="TrayLanguageToggle" />
              </div>
            </div>
          </TraySection>

          <TraySection title={t("nav.sectionAbout")}>
            <nav aria-label={t("nav.aboutLabel")} className="flex flex-col">
              {referenceLinks.map(({ to, labelKey }) => (
                <TrayNavRow
                  key={to}
                  to={to}
                  label={t(labelKey)}
                  variant="reference"
                  onClick={close}
                />
              ))}
            </nav>
          </TraySection>

          {/* The imprint, shared with the site footer so the org number and the
              version cannot drift between them. Facts only — the tray owns the
              links and controls above. */}
          <div className="mt-5 shrink-0">
            <LegendDivider id="TrayLegendDivider" className="my-4" />
            <div className="flex flex-col items-center gap-2.5 px-3 text-center">
              <CreatorLine layout="stacked" className="leading-relaxed" />
              <VersionStamp />
              {/* Renders nothing unless analytics is configured. Closing the tray
                  first is required, not cosmetic: the Sheet overlay is z-[2000]
                  and the banner z-[1300], so reopening it from an open tray would
                  hide it behind the overlay entirely. */}
              <CookieSettingsButton onActivate={close} />
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
