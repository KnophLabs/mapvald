import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

/* Bake the app version (single source of truth: package.json) into the bundle
 * at build time so the footer can show it. Exposed as the __APP_VERSION__ global
 * via `define` below; mirrored in vitest.config.ts so tests resolve it too. */
const { version: APP_VERSION } = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf-8"),
) as { version: string };

/* Mapvald-custom dev-server port. We deliberately pick a non-standard port so
 * `npm run dev` doesn't collide with sibling projects (and so Playwright's
 * webServer block in playwright.config.ts can rely on a stable URL). Override
 * with MAPVALD_PORT. */
/* Guard a malformed MAPVALD_PORT (empty, whitespace, or a typo): a NaN port makes
 * Vite's server/preview config invalid and fails startup, so fall back to the
 * default when it doesn't parse to a positive integer. */
const parsedPort = Number.parseInt(process.env.MAPVALD_PORT ?? "", 10);
const DEV_PORT = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 7090;

export default defineConfig(({ command }) => ({
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
  },
  plugins: [
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tailwindcss(),
    /* `server: { entry: "server" }` points TanStack Start's bundled server entry
     * at src/server.ts, which wraps SSR with our error normalizer. */
    tanstackStart({ server: { entry: "server" } }),
    viteReact(),
    /* Cloudflare Workers runtime (workerd) for the build only, so the production
     * bundle targets Workers while `npm run dev` stays on fast Node SSR. For a
     * prod-accurate local check, `npm run preview` builds + runs `wrangler dev`.
     * Worker config lives in wrangler.jsonc. */
    ...(command === "build" ? [cloudflare({ viteEnvironment: { name: "ssr" } })] : []),
  ],
  server: {
    /* host: true binds to 0.0.0.0 (all interfaces) instead of just localhost,
     * so the dev server is reachable from other machines on the LAN — e.g.
     * http://192.168.86.34:7090. Vite prints the Network URL on start. */
    host: true,
    port: DEV_PORT,
    strictPort: true,
  },
  preview: {
    host: true,
    port: DEV_PORT,
    strictPort: true,
  },
}));
