import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Check, ExternalLink } from "lucide-react";
import { ProductScreenshot } from "./ProductScreenshot";
import type { CompanionProject } from "../CompanionSection.types";

/* One sibling product: what it is, what it does, and what it looks like.
 *
 * Only the product name is the link, and its ::after is stretched over the
 * card so the whole card is still one tap target on a phone. That keeps the
 * anchor text to the name alone — wrapping the card in the <a> made the
 * description, host and alt text all part of the anchor, which dilutes what a
 * crawler reads the link to be about. The new-tab hint and the one-liner reach
 * assistive tech through aria-describedby instead. */
export const CompanionCard = ({ project }: { project: CompanionProject }): ReactElement => {
  const { t } = useTranslation();
  const descriptionId = `companion-${project.slug}-description`;
  const newTabId = `companion-${project.slug}-new-tab`;
  return (
    <article
      id={`CompanionCard-${project.slug}`}
      data-testid={`companion-card-${project.slug}`}
      className="group relative grid overflow-hidden rounded-2xl border border-border bg-card transition-colors duration-200 hover:border-primary/40 motion-reduce:transition-none md:grid-cols-[minmax(0,1fr)_18rem]"
    >
      <div className="p-5 sm:p-7">
        <div className="flex items-center gap-3">
          <img
            src={project.logoSrc}
            alt=""
            width={40}
            height={40}
            loading="lazy"
            decoding="async"
            className="h-10 w-10 shrink-0 rounded-xl"
          />
          <h3 className="font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            <a
              id={`companion-${project.slug}-link`}
              data-testid={`companion-link-${project.slug}`}
              href={project.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby={`${descriptionId} ${newTabId}`}
              className="underline decoration-accent decoration-1 underline-offset-4 transition-[text-decoration-thickness] after:absolute after:inset-0 after:rounded-2xl after:content-[''] group-hover:decoration-2 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring motion-reduce:transition-none"
            >
              {project.name}
            </a>
          </h3>
        </div>
        <span id={newTabId} className="sr-only">
          {t("companion.opensInNewTab")}
        </span>
        <p
          id={descriptionId}
          className="mt-4 max-w-prose text-base leading-relaxed text-muted-foreground"
        >
          {t(project.bodyKey)}
        </p>
        <ul className="mt-5 space-y-2.5" data-testid={`companion-highlights-${project.slug}`}>
          {project.highlightKeys.map((key) => (
            <li key={key} className="flex items-start gap-2.5 text-sm text-foreground">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              {t(key)}
            </li>
          ))}
        </ul>
        <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary dark:text-foreground/85">
          {project.host}
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </div>
      <ProductScreenshot
        screenshot={project.screenshot}
        className="border-t border-border md:border-l md:border-t-0"
      />
    </article>
  );
};
