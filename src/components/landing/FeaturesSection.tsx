import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Map as MapIcon, Navigation, HardDrive } from "lucide-react";

interface Feature {
  title: string;
  body: string;
}

export const FeaturesSection = (): ReactElement => {
  const { t } = useTranslation();
  const features = (t("features", { returnObjects: true }) as Feature[]) ?? [];
  const icons = [MapIcon, Navigation, HardDrive];
  return (
    <section id="FeaturesSection" className="border-t border-border bg-card/40">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-20">
        <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {t("featuresTitle")}
        </h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => {
            const Icon = icons[i] ?? MapIcon;
            return (
              <div
                key={f.title}
                className="group relative overflow-hidden rounded-2xl border border-border bg-background p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-5 top-4 font-display text-sm font-semibold text-muted-foreground/40"
                >
                  {`0${i + 1}`}
                </span>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/15 transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
