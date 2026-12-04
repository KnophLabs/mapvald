import type { CompanionProject } from "./CompanionSection.types";

/* The referral parameters let the other product's analytics attribute the
 * visit. medium=referral keeps it out of the paid/campaign buckets. */
const REFERRAL_QUERY = "utm_source=mapvald&utm_medium=referral&utm_campaign=companion";

/* Adding a product here adds a card — nothing else needs to change beyond its
 * assets in public/brands/ and its keys in both locale files. */
export const COMPANION_PROJECTS: ReadonlyArray<CompanionProject> = [
  {
    slug: "matepoints",
    name: "MatePoints",
    href: `https://matepoints.app/?${REFERRAL_QUERY}`,
    host: "matepoints.app",
    logoSrc: "/brands/matepoints.svg",
    bodyKey: "companion.matepoints.body",
    highlightKeys: [
      "companion.matepoints.highlights.audience",
      "companion.matepoints.highlights.leaderboard",
      "companion.matepoints.highlights.free",
    ],
    screenshot: {
      light: {
        avif: "/brands/matepoints/leaderboard-light.avif",
        webp: "/brands/matepoints/leaderboard-light.webp",
      },
      dark: {
        avif: "/brands/matepoints/leaderboard-dark.avif",
        webp: "/brands/matepoints/leaderboard-dark.webp",
      },
      width: 780,
      height: 1688,
      altKey: "companion.matepoints.screenshotAlt",
    },
  },
];
