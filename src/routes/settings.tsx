import { createFileRoute } from "@tanstack/react-router";
import { pageSeo, SOURCE_URL } from "../lib/seo";
import { SettingsSkeleton } from "../components/skeletons/PageSkeletons";
import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ExternalLink } from "lucide-react";
import { AppShell } from "../components/AppShell";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { ThemeToggle } from "../components/ThemeToggle";
import { ClientOnly } from "../components/ClientOnly";
import { Button } from "../components/ui/button";
import "../lib/i18n";

const SettingsPage = (): ReactElement => {
  const { t } = useTranslation();

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-2xl px-6 py-10">
        <h1 className="font-display text-3xl font-semibold tracking-tight">{t("nav.settings")}</h1>

        {/* Appearance. The tray carries the same control; this is the place
            someone goes looking for it, and it has room for the words. */}
        <section
          id="SettingsAppearance"
          className="mt-8 rounded-2xl border border-border bg-card p-6"
        >
          <h2 className="font-display text-lg font-semibold">{t("settings.appearance")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("settings.appearanceHint")}</p>
          <div className="mt-4">
            <ClientOnly>
              <ThemeToggle id="SettingsThemeToggle" labels />
            </ClientOnly>
          </div>
        </section>

        {/* Language */}
        <section
          id="SettingsLanguage"
          className="mt-6 rounded-2xl border border-border bg-card p-6"
        >
          <h2 className="font-display text-lg font-semibold">{t("settings.languageTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("settings.languageHint")}</p>
          <div className="mt-4">
            <LanguageSwitcher />
          </div>
        </section>

        {/* About. There are no accounts: everything lives on this device, so the
            useful thing to say here is where the data is and where the code is. */}
        <section id="SettingsAbout" className="mt-6 rounded-2xl border border-border bg-card p-6">
          <h2 className="font-display text-lg font-semibold">{t("settings.aboutTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("settings.aboutBody")}</p>
          <Button id="SettingsSourceLink" asChild variant="outline" className="mt-4">
            <a
              href={SOURCE_URL}
              target="_blank"
              rel="noreferrer"
              data-testid="settings-source-link"
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              {t("settings.viewSource")}
            </a>
          </Button>
        </section>
      </div>
    </AppShell>
  );
};

export const Route = createFileRoute("/settings")({
  head: () =>
    pageSeo({
      title: "Settings — Mapvald",
      description: "Choose Mapvald’s theme and language.",
      path: "/settings",
      noindex: true,
    }),
  component: SettingsPage,
  pendingComponent: SettingsSkeleton,
});
