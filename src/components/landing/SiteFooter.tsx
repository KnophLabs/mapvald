import { type ReactElement, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { CreatorLine, VersionStamp } from "../Colophon";
import { CookieSettingsButton } from "../consent";
import { LegendDivider } from "../LegendDivider";
import { ThemeToggle } from "../ThemeToggle";
import { LanguageToggle } from "../LanguageToggle";
import { ClientOnly } from "../ClientOnly";
import { Wordmark } from "../Wordmark";

/* A footer link with an animated gold underline that draws in on hover —
 * replaces the static underline so the nav reads as a clean field-guide index. */
const FooterLink = ({ to, children }: { to: string; children: ReactNode }): ReactElement => (
  <Link
    to={to}
    className="group inline-flex items-center justify-center py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
  >
    <span className="relative">
      {children}
      <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-accent transition-all duration-300 ease-out group-hover:w-full" />
    </span>
  </Link>
);

export const SiteFooter = (): ReactElement => {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-border">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-6 sm:py-14">
        {/* Brand + tagline — a centered editorial colophon */}
        <div className="flex flex-col items-center gap-3 text-center">
          <Link to="/">
            <Wordmark size={32} />
          </Link>
          <p className="max-w-xs font-display text-sm italic text-muted-foreground">
            {t("footerTagline")}
          </p>
        </div>

        <LegendDivider id="FooterLegendDivider" className="my-8" />

        {/* Nav: a balanced 2×2 grid on phones, an inline row on larger screens */}
        <nav className="grid grid-cols-2 gap-x-12 gap-y-1 text-center sm:flex sm:flex-wrap sm:justify-center sm:gap-x-8">
          <FooterLink to="/how-it-works">{t("footerHowItWorks")}</FooterLink>
          <FooterLink to="/terms">{t("footerTerms")}</FooterLink>
          <FooterLink to="/privacy">{t("footerPrivacy")}</FooterLink>
        </nav>

        {/* Preferences. The marketing pages have no app bar to hang these on,
            and the app's menu tray offers exactly the same pair — so a visitor
            who has not signed in can still switch theme or language, and the
            two surfaces cannot drift apart. Client-only: both read browser
            state SSR cannot see. */}
        <div
          id="FooterPreferences"
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <ClientOnly>
            <ThemeToggle id="FooterThemeToggle" size="sm" />
          </ClientOnly>
          <ClientOnly>
            <LanguageToggle id="FooterLanguageToggle" />
          </ClientOnly>
        </div>

        {/* Imprint — shared with the menu tray, which is the only place
            installed-PWA users can reach these facts. */}
        <CreatorLine className="mt-8 text-center" />
        <div className="mt-5 flex flex-col items-center gap-3">
          <VersionStamp />
          {/* Renders nothing unless analytics is configured. */}
          <CookieSettingsButton />
        </div>
      </div>
    </footer>
  );
};
