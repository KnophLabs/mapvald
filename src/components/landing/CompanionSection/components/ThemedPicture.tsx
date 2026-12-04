import { type ReactElement } from "react";
import type { Theme } from "@/types/Theme.types";
import type { CompanionScreenshot, ScreenshotSources } from "../CompanionSection.types";

interface ThemedPictureProps {
  sources: ScreenshotSources;
  screenshot: CompanionScreenshot;
  alt: string;
  theme: Theme;
  className: string;
}

/* One theme's screenshot as AVIF with a WebP fallback. Lazy, so the copy for
 * the theme not in use — display:none via the dark: variant — is never
 * fetched. */
export const ThemedPicture = ({
  sources,
  screenshot,
  alt,
  theme,
  className,
}: ThemedPictureProps): ReactElement => (
  <picture className={className} data-testid={`companion-screenshot-${theme}`}>
    <source type="image/avif" srcSet={sources.avif} />
    <img
      src={sources.webp}
      alt={alt}
      width={screenshot.width}
      height={screenshot.height}
      loading="lazy"
      decoding="async"
      className="block h-auto w-full"
    />
  </picture>
);
