import { defineConfig, devices } from "@playwright/test";
import { APP_PORT, BASE_URL } from "./tests/e2e/config";
import { CONSENT_KEY } from "./src/lib/consent";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "html",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    /* The dev server runs with a dummy GA id (see webServer.env) so 04-03 can
     * exercise the consent banner for real. The banner is a fixed bottom-anchored
     * overlay, so an *undecided* visitor renders it on every page — where its card
     * sits on top of whatever is at the bottom of the viewport and swallows the
     * click. That made unrelated specs fail on "subtree intercepts pointer events".
     *
     * Seeding a decided value makes every other spec behave like a returning
     * visitor, which is what they are actually about. 04-03 removes the key in its
     * own beforeEach via addInitScript, which runs before page scripts on every
     * navigation, so the consent spec still starts undecided and keeps its
     * coverage. "denied" rather than "granted" so no spec loads gtag.js. */
    storageState: {
      cookies: [],
      origins: [
        {
          origin: BASE_URL,
          localStorage: [{ name: CONSENT_KEY, value: "denied" }],
        },
      ],
    },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run dev",
    url: `http://localhost:${APP_PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    /* VITE_MAX_UPLOAD_MB constrains
     * the upload hard ceiling to 25 MB so the oversized-file rejection can be
     * exercised with a small fixture — safely above the ~16.5 MB GeoPDF fixture,
     * so every other upload spec is unaffected. */
    env: {
      ...process.env,
      VITE_MAX_UPLOAD_MB: "25",
      /* A dummy GA4 id so the cookie-consent banner and its gating are present
       * to test (04-03). It's never a real property — gtag.js requests with it
       * record nothing; the spec asserts DOM/storage, not network. */
      VITE_GA_MEASUREMENT_ID: "G-E2ETEST00",
    } as Record<string, string>,
  },
});
