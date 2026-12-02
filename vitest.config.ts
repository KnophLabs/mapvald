import { defineProject } from "vitest/config";
import react from "@vitejs/plugin-react";
import * as fs from "fs";
import * as path from "path";

/* Mirror vite.config.ts's __APP_VERSION__ define so components that read it
 * (e.g. the footer version chip) resolve a real value under test instead of
 * throwing on an undefined global. */
const { version: APP_VERSION } = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "package.json"), "utf-8"),
) as { version: string };

export default defineProject({
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
  },
  plugins: [react()],
  test: {
    name: "component",
    root: path.resolve(__dirname, "./"),
    globals: true,
    environment: "jsdom",
    setupFiles: ["./tests/setup-ui.ts"],
    include: ["**/*.test.{ts,tsx}"],
    exclude: [
      "**/integration/**",
      "**/e2e/**",
      "**/node_modules/**",
      "**/.output/**",
      "**/.vinxi/**",
      "**/.tanstack/**",
      "**/dist/**",
    ],
    testTimeout: 10000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
