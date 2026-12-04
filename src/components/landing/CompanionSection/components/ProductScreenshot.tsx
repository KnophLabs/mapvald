import { type ReactElement } from "react";
import { ThemedPicture } from "./ThemedPicture";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Theme } from "@/types/Theme.types";
import type { CompanionScreenshot } from "../CompanionSection.types";

interface ProductScreenshotProps {
  screenshot: CompanionScreenshot;
  className?: string;
}

/* A real screenshot in a phone frame, cropped by the card's bottom edge. Only
 * the top of the screen shows — that is where the product's character is —
 * and the cut says "there is more" without a second call to action. */
export const ProductScreenshot = ({
  screenshot,
  className,
}: ProductScreenshotProps): ReactElement => {
  const { t } = useTranslation();
  const alt = t(screenshot.altKey);
  return (
    <div
      data-testid="companion-screenshot"
      className={cn(
        "flex items-end justify-center bg-[var(--map-canvas)] px-6 pt-8 sm:pt-10",
        className,
      )}
    >
      {/* The bezel is a device, not a surface, so it stays dark in both themes;
          in dark mode it is lifted a step off the page so its edge still
          reads. */}
      <div className="h-[300px] w-[220px] overflow-hidden rounded-t-[2rem] border-[7px] border-b-0 border-neutral-900 bg-background shadow-xl dark:border-neutral-700 sm:h-[340px] sm:w-[240px]">
        <ThemedPicture
          sources={screenshot.light}
          screenshot={screenshot}
          alt={alt}
          theme={Theme.Light}
          className="block dark:hidden"
        />
        <ThemedPicture
          sources={screenshot.dark}
          screenshot={screenshot}
          alt={alt}
          theme={Theme.Dark}
          className="hidden dark:block"
        />
      </div>
    </div>
  );
};
