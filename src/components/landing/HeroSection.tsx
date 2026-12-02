import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { Button } from "../ui/button";
import { Compass, MapPin } from "lucide-react";
import { HeroMapPreview } from "./HeroMapPreview";
import { SOURCE_URL } from "../../lib/seo";

export const HeroSection = (): ReactElement => {
  const { t } = useTranslation();
  return (
    <section id="HeroSection" className="relative overflow-hidden topo-bg">
      <div className="topo-lines absolute inset-0 opacity-50" aria-hidden="true" />
      {/* Warm glow anchoring the composition toward the headline */}
      <div
        className="pointer-events-none absolute -left-32 top-0 h-[28rem] w-[28rem] rounded-full bg-primary/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24 md:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-8">
          {/* Text column */}
          <div>
            <div className="mapvald-rise flex items-center gap-3 text-primary">
              <Compass className="h-5 w-5" />
              <span className="text-xs font-medium uppercase tracking-[0.18em]">
                {t("heroEyebrow")}
              </span>
            </div>
            <h1
              className="mapvald-rise mt-6 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl md:text-6xl lg:text-[4rem]"
              style={{ animationDelay: "80ms" }}
            >
              {t("heroTitle")}
              <br />
              <span className="relative text-primary">
                {t("heroTitleAccent")}
                <svg
                  className="absolute -bottom-2 left-0 h-3 w-full text-accent"
                  viewBox="0 0 200 12"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 8 C 50 2, 150 2, 198 7"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p
              className="mapvald-rise mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
              style={{ animationDelay: "160ms" }}
            >
              {t("heroBody")}
            </p>
            <div
              className="mapvald-rise mt-8 flex flex-wrap items-center gap-3 sm:mt-10"
              style={{ animationDelay: "240ms" }}
            >
              <Button id="HeroPrimaryCta" asChild size="lg" className="h-12 px-6 text-base">
                <Link to="/app">
                  <MapPin className="mr-2 h-4 w-4" />
                  <span>{t("heroCta")}</span>
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
                <a id="HeroSourceLink" href={SOURCE_URL} target="_blank" rel="noreferrer">
                  {t("heroSecondary")}
                </a>
              </Button>
            </div>
            <p
              className="mapvald-rise mt-6 text-sm text-muted-foreground"
              style={{ animationDelay: "320ms" }}
            >
              {t("trustLine")}
            </p>
          </div>

          {/* Visual column */}
          <div className="mapvald-rise hidden lg:block" style={{ animationDelay: "220ms" }}>
            <HeroMapPreview />
          </div>
        </div>
      </div>
    </section>
  );
};
