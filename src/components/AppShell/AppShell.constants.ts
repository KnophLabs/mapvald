/* Reference links that otherwise live only in the landing footer.
 *
 * The installed app redirects "/" straight to the map, so its users never reach
 * that footer and the menu tray is the sole route to these. */
export const referenceLinks: ReadonlyArray<{ to: string; labelKey: string }> = [
  { to: "/how-it-works", labelKey: "footerHowItWorks" },
  { to: "/terms", labelKey: "footerTerms" },
  { to: "/privacy", labelKey: "footerPrivacy" },
];
