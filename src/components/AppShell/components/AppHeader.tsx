import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/Wordmark";

interface AppHeaderProps {
  /* The map page's bar: 56px instead of 64px, tighter gutters. */
  compact?: boolean;
  onOpenMenu: () => void;
}

/* The app shell header: a wordmark and one Menu button, at every width.
 *
 * It used to carry three inline nav links, a language select and an auth control
 * from `md:` up, with a separate collapsed bar below it — two navigation models
 * to keep in step, and the map page had no room for the wide one anyway.
 *
 * Now the tray is the only navigation. That leaves one model to maintain, gives
 * the map back the width the links were taking, and gives the preferences and
 * the imprint somewhere to live on an app screen — which has no footer of its
 * own to put them in.
 *
 * Translucent with a blur so the map shows through the bar rather than being
 * cut off by it. */
export const AppHeader = ({ compact = false, onOpenMenu }: AppHeaderProps): ReactElement => {
  const { t } = useTranslation();

  return (
    <header
      id="AppHeader"
      className={`flex items-center justify-between border-b border-border bg-card/80 backdrop-blur ${
        compact ? "h-14 px-3 sm:px-4" : "h-16 px-4 sm:px-6"
      }`}
    >
      <Link to="/" className="min-w-0" aria-label={t("appName")}>
        <Wordmark size={28} />
      </Link>
      {/* No aria-label: the visible word is the accessible name. Setting one to
          "Open menu" while the button reads "Menu" would make the two disagree,
          which breaks voice control — the user says what they see and nothing
          matches (WCAG 2.5.3, Label in Name). */}
      <Button
        variant="outline"
        size="sm"
        onClick={onOpenMenu}
        className="gap-2"
        data-testid="open-menu"
      >
        <Menu className="h-4 w-4" />
        <span>{t("nav.menuTitle")}</span>
      </Button>
    </header>
  );
};
