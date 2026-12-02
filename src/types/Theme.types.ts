/* The two themes the app can render. Cross-cutting — the toggle, the menu tray,
 * the colophon and Settings all import it — so it lives here rather than beside
 * any one of them. The values are the strings written to localStorage and, for
 * Dark, the class name applied to <html>, so they are part of the storage
 * contract and cannot be renamed freely. */
export enum Theme {
  Light = "light",
  Dark = "dark",
}
