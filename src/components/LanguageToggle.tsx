import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";

import { setLocale, SupportedLocale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface LanguageToggleProps {
  /* Container id, and the stem for each option's test id. Required for the same
   * reason ThemeToggle's is: a responsive layout can mount this twice. */
  id: string;
  className?: string;
}

/* Language as a two-option pill rather than a dropdown.
 *
 * `LanguageSwitcher` (a Select) still serves the wider surfaces. This exists for
 * the menu tray, where a 130px dropdown was the heaviest thing on the panel and
 * there are only ever two languages to choose between — so the whole choice fits
 * in the space the trigger alone used to take.
 *
 * Same treatment as ThemeToggle: a full-radius track with the active half lifted
 * onto the page colour. The pair reads as one control group in the Preferences
 * section, which is the point of matching them. */
export const LanguageToggle = ({ id, className }: LanguageToggleProps): ReactElement => {
  const { t, i18n } = useTranslation();
  const current = i18n.language?.startsWith("nb") ? SupportedLocale.Nb : SupportedLocale.En;

  const options: ReadonlyArray<{ value: SupportedLocale; short: string; full: string }> = [
    { value: SupportedLocale.En, short: "EN", full: "English" },
    { value: SupportedLocale.Nb, short: "NO", full: "Norsk bokmål" },
  ];

  return (
    <div
      id={id}
      role="radiogroup"
      aria-label={t("language")}
      className={cn(
        "inline-flex h-9 items-center gap-0.5 rounded-full border bg-secondary p-[3px]",
        className,
      )}
    >
      {options.map(({ value, short, full }) => {
        const active = value === current;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            /* The full language name is the accessible name; the pill shows the
             * two-letter form because the tray row has no width for more. */
            aria-label={full}
            title={full}
            data-testid={`${id}-${value}`}
            onClick={(): void => void setLocale(value)}
            className={cn(
              "inline-flex h-[30px] min-w-[38px] items-center justify-center rounded-full px-2 text-xs font-medium",
              "transition-colors focus-visible:ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-none",
              active
                ? "bg-background text-foreground shadow"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {short}
          </button>
        );
      })}
    </div>
  );
};
