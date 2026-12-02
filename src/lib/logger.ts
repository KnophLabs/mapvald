/* Centralized logger. Replaces scattered console.* calls so logging policy
 * lives in one place:
 *   - debug/info: dev only (or when VITE_ENABLE_CONSOLE_LOGS=true)
 *   - warn/error: always written to the console (so prod Worker/browser logs
 *     still capture them), and error also goes through reportError() — the hook
 *     where a real error sink (Sentry, Logflare, …) can be wired in later.
 * Works in both the browser and the SSR/Worker context (import.meta.env is
 * statically replaced by Vite at build time). */

export type LogContext = Record<string, unknown>;

const verbose = (): boolean =>
  import.meta.env.DEV || import.meta.env.VITE_ENABLE_CONSOLE_LOGS === "true";

/* Production error sink hook — no-op for now. Centralised so wiring Sentry et al.
 * later touches a single function. */
const reportError = (message: string, error: unknown, context?: LogContext): void => {
  /* intentionally empty until an error-tracking service is configured */
  void message;
  void error;
  void context;
};

export const logger = {
  debug: (message: string, context?: LogContext): void => {
    if (verbose()) console.debug(`[debug] ${message}`, context ?? "");
  },
  info: (message: string, context?: LogContext): void => {
    if (verbose()) console.info(`[info] ${message}`, context ?? "");
  },
  warn: (message: string, context?: LogContext): void => {
    console.warn(`[warn] ${message}`, context ?? "");
  },
  error: (message: string, error?: unknown, context?: LogContext): void => {
    console.error(`[error] ${message}`, error ?? "", context ?? "");
    if (!import.meta.env.DEV) reportError(message, error, context);
  },
};
