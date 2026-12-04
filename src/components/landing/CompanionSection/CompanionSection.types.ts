/* One encoded image, offered as AVIF with a WebP fallback. */
export interface ScreenshotSources {
  avif: string;
  webp: string;
}

/* A real screenshot of the sibling product, one per theme so the card never
 * shows a white phone inside a dark page. Width and height are the intrinsic
 * size, set on the <img> so the frame reserves its space before it loads. */
export interface CompanionScreenshot {
  light: ScreenshotSources;
  dark: ScreenshotSources;
  width: number;
  height: number;
  /* i18n key for the alt text. The screenshot carries meaning — it is what the
   * product looks like — so it is described, not hidden. */
  altKey: string;
}

/* A sibling product from Knoph Labs, shown on the landing page. */
export interface CompanionProject {
  /* Stable slug, used for element ids and test ids. */
  slug: string;
  /* Brand name, shown as-is in every locale. It is also the link's anchor
   * text, which is what search engines read as the link's subject. */
  name: string;
  /* Outbound URL, including the referral parameters. */
  href: string;
  /* Bare host shown under the description, so the visitor sees where the
   * link goes before following it. */
  host: string;
  /* Logo served from this app's own /public, never hotlinked — the landing
   * page promises that nothing but map tiles and accepted analytics leaves
   * the device. */
  logoSrc: string;
  /* i18n key for the one-line description. */
  bodyKey: string;
  /* i18n keys for the short list of what the product does. */
  highlightKeys: ReadonlyArray<string>;
  screenshot: CompanionScreenshot;
}
