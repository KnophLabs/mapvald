/* Ambient types for the Google Analytics (gtag.js) globals and the app's
 * Vite env vars. gtag.js attaches `dataLayer` and `gtag` to window at runtime;
 * we declare them so src/lib/analytics.ts can push commands with types on. */

interface ImportMetaEnv {
  /* GA4 Measurement ID (e.g. "G-XXXXXXXXXX"). Optional: when unset, analytics
   * and the whole cookie-consent surface are disabled — see src/lib/analytics.ts. */
  readonly VITE_GA_MEASUREMENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/* gtag pushes its `arguments` object onto dataLayer; entries are therefore a
 * mix of primitives and config objects, so `unknown[]` is the honest type. */
type GtagArgs = unknown[];

interface Window {
  /* Entries must be real `arguments` objects for gtag.js to treat them as
   * commands — see the warning in src/lib/analytics.ts. Third-party scripts can
   * also push plain arrays, so the union is the honest type. */
  dataLayer?: (IArguments | GtagArgs)[];
  gtag?: (...args: GtagArgs) => void;
  /* gtag.js reads window["ga-disable-<ID>"] on every hit — setting it true is
   * the documented opt-out that stops all measurement after consent is withdrawn. */
  [key: `ga-disable-${string}`]: boolean | undefined;
}
