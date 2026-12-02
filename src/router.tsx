import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import type { i18n as I18nInstance } from "i18next";
import { routeTree } from "./routeTree.gen";
import { PageSkeleton } from "./components/PageSkeleton";
import { clientI18n, createI18nInstance, resolveLocale, SupportedLocale } from "./lib/i18n";

export const getRouter = () => {
  const queryClient = new QueryClient();

  /* One i18n instance per render: the server builds a fresh one in the request's
   * locale (cookie or Accept-Language) so SSR renders the right language with no
   * shared-state race; the client reuses its session instance. Provided through
   * context to __root, so server and client hydrate in the same language. */
  let i18n: I18nInstance;
  if (typeof document !== "undefined") {
    i18n = clientI18n;
  } else {
    let locale = SupportedLocale.En;
    try {
      locale = resolveLocale();
    } catch {
      /* No request context (e.g. prerender) — fall back to English. */
    }
    i18n = createI18nInstance(locale);
  }

  const router = createRouter({
    routeTree,
    context: { queryClient, i18n },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    /* Show a skeleton page after 150ms of pending navigation, and keep it on
     * screen for at least 300ms so it doesn't flash on fast transitions. */
    defaultPendingComponent: PageSkeleton,
    defaultPendingMs: 150,
    defaultPendingMinMs: 300,
  });

  return router;
};
