import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { pageSeo, softwareApplicationJsonLd } from "../lib/seo";
import { useEffect } from "react";
import { LandingSkeleton } from "../components/skeletons/PageSkeletons";
import "../lib/i18n";
import { HeroSection } from "../components/landing/HeroSection";
import { FeaturesSection } from "../components/landing/FeaturesSection";
import { InstallSection } from "../components/landing/InstallSection";
import { ClientOnly } from "../components/ClientOnly";
import { Wordmark } from "../components/Wordmark";
import { SiteFooter } from "../components/landing/SiteFooter";
import { CompanionSection } from "../components/landing/CompanionSection";
import { detectStandalone } from "../hooks/usePwaInstall";

const Index = (): React.ReactElement => {
  const navigate = useNavigate();

  /* Users who launched the installed app don't need the marketing intro — send
   * them straight to the map. (start_url already does this on launch; this also
   * covers in-app navigation back to "/".) */
  useEffect(() => {
    if (detectStandalone()) void navigate({ to: "/app" });
  }, [navigate]);

  return (
    <div id="LandingPage" className="min-h-screen bg-background">
      {/* Wordmark only. The language and theme controls moved into the footer's
          Colophon, which is also where the app's menu tray gets them from — one
          definition of "preferences" for the whole product. The page's own CTAs
          live in the hero, so the bar has no work left to
          do. */}
      <header className="mx-auto flex max-w-6xl items-center px-5 py-4 sm:px-6 sm:py-5">
        <Wordmark size={36} />
      </header>
      <HeroSection />
      <FeaturesSection />
      <ClientOnly>
        <InstallSection />
      </ClientOnly>
      <CompanionSection />
      <SiteFooter />
    </div>
  );
};

export const Route = createFileRoute("/")({
  head: () => ({
    ...pageSeo({
      title: "Mapvald — Your maps, where you need them. Even off-grid.",
      description:
        "Overlay georeferenced PDF maps on a live map with real-time GPS. Built for hikers, orienteers, hunters and ski tourers. Works offline.",
      path: "/",
      ogTitle: "Your maps, where you need them. Even off-grid.",
    }),
    /* Structured data on the landing page only — it describes the product, and
     * repeating it per page would just be duplicate entities. */
    scripts: [
      {
        type: "application/ld+json",
        children: softwareApplicationJsonLd(),
      },
    ],
  }),
  component: Index,
  pendingComponent: LandingSkeleton,
});
