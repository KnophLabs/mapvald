import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Moon, Sun } from "lucide-react";

import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/useTheme";
import { Theme } from "@/types/Theme.types";

interface ThemeToggleProps {
  /* Container id, and the stem the two radios' test ids are built from.
   *
   * Supplied by the caller rather than hardcoded because responsive layouts
   * mount this twice — once in a `md:flex` bar and once in a `md:hidden` one —
   * and a fixed id would put the same value in the document twice. Only one is
   * ever visible, but duplicate ids are invalid regardless and break any
   * getElementById or id-based selector. */
  id: string;
  /* 32px instead of 36px — for the compact map header and the colophon row. */
  size?: "sm" | "default";
  /* Show "Light" / "Dark" beside the glyphs. Only where there is room for words:
   * the Settings appearance row, not the header. */
  labels?: boolean;
  className?: string;
}

/* The light/dark switch. Built from the vocabulary the design system already
 * uses for Tabs: a full-radius track in --secondary with a hairline, and the
 * active half lifted onto the page colour with the base shadow. Ink weight alone
 * was unreadable in dark, which is why the active half gets a surface rather
 * than just a stronger colour.
 *
 * A radiogroup rather than a switch: "on/off" has no natural mapping to
 * light/dark, and a two-option radiogroup announces which one is selected. */
export const ThemeToggle = ({
  id,
  size = "default",
  labels = false,
  className,
}: ThemeToggleProps): ReactElement => {
  const { t } = useTranslation();
  const { theme, select } = useTheme();

  const options: ReadonlyArray<{
    value: Theme;
    label: string;
    Icon: typeof Sun;
  }> = [
    { value: Theme.Light, label: t("theme.light"), Icon: Sun },
    { value: Theme.Dark, label: t("theme.dark"), Icon: Moon },
  ];

  return (
    <div
      id={id}
      role="radiogroup"
      aria-label={t("theme.label")}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full border bg-secondary p-[3px]",
        size === "sm" ? "h-8" : "h-9",
        className,
      )}
    >
      {options.map(({ value, label, Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            data-testid={`${id}-${value}`}
            onClick={(): void => select(value)}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-full font-medium",
              "transition-colors focus-visible:ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-none",
              size === "sm" ? "h-[26px] min-w-[26px] text-xs" : "h-[30px] min-w-[30px] text-sm",
              labels && "px-3",
              active
                ? "bg-background text-foreground shadow"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} aria-hidden="true" />
            {labels ? <span>{label}</span> : undefined}
          </button>
        );
      })}
    </div>
  );
};
