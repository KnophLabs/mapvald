import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { CompanionCard } from "./components/CompanionCard";
import { COMPANION_PROJECTS } from "./companionProjects";

/* "Also from Knoph Labs" — the landing page's link out to sibling products.
 *
 * Landing page only, on purpose: one contextual link from the homepage is a
 * meaningful reference, while the same link stamped into every page's footer
 * reads as a link scheme between sites that share an owner — and the field app
 * itself has no room for it. */
export const CompanionSection = (): ReactElement => {
  const { t } = useTranslation();
  return (
    <section
      id="CompanionSection"
      aria-labelledby="companion-title"
      className="border-t border-border"
    >
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-6 sm:py-16">
        <h2
          id="companion-title"
          className="font-display text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          {t("companion.title")}
        </h2>
        {/* Says why a map app links to a chore app: same maker. Without it the
            card reads as an advert. */}
        <p
          id="companion-intro"
          className="mt-2 max-w-prose text-base leading-relaxed text-muted-foreground"
        >
          {t("companion.intro")}
        </p>
        <ul className="mt-6 grid max-w-4xl gap-4 sm:mt-8">
          {COMPANION_PROJECTS.map((project) => (
            <li key={project.slug}>
              <CompanionCard project={project} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
