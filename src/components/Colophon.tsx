import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

/* Imprint facts: who made this, and which build you're looking at.
 *
 * These surface in two places — the landing footer and the phone menu tray.
 * Installed-PWA users are redirected off "/" and never see the footer, so the
 * tray has to carry the same facts. Sharing the markup is what keeps the org
 * number and the version from drifting apart between the two. */

/* The gold locator diamond on a hairline is deliberately NOT shared: it's a
 * decorative motif whose proportions differ per surface, and a wrong-looking
 * rule is cheap. A wrong org number or a stale version is not. */

interface CreatorLineProps {
  /* "inline" = one wide line, middot-separated, for the landing footer.
     "stacked" = two lines for the ~200px-wide phone tray, where the inline
     form breaks mid-number and orphans "Org." from the digits. */
  layout?: "inline" | "stacked";
  className?: string;
}

export const CreatorLine = ({ layout = "inline", className }: CreatorLineProps): ReactElement => (
  <p className={cn("text-xs text-muted-foreground/80", className)}>
    <span className="whitespace-nowrap">
      © <span suppressHydrationWarning>{new Date().getFullYear()}</span>{" "}
      <a
        href="https://knophlabs.no"
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium underline-offset-4 transition-colors hover:text-foreground hover:underline"
      >
        Knoph Labs AS
      </a>
    </span>
    {layout === "stacked" ? <br /> : <span className="mx-1.5 text-border">·</span>}
    <span className="whitespace-nowrap">Org. 937 285 124</span>
  </p>
);

/* Edition stamp — the version as a map sheet's edition mark. Stays selectable
 * text, not an image, because people read it out to support. */
export const VersionStamp = ({ className }: { className?: string }): ReactElement => {
  const { t } = useTranslation();
  return (
    <span
      data-testid="app-version"
      title={t("footerVersion", { version: __APP_VERSION__ })}
      className={cn(
        "inline-flex items-center rounded-full border border-border bg-card/60 px-2.5 py-1 font-mono text-[11px] leading-none tracking-[0.1em] text-muted-foreground/90",
        className,
      )}
    >
      v{__APP_VERSION__}
    </span>
  );
};
