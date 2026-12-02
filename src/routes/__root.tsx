import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactElement } from "react";

import { I18nextProvider } from "react-i18next";
import type { i18n as I18nInstance } from "i18next";
import appCss from "../styles.css?url";
import faviconUrl from "../assets/mapvald-logo.svg";
import { OG_IMAGE_ALT, OG_IMAGE_HEIGHT, OG_IMAGE_URL, OG_IMAGE_WIDTH } from "@/lib/seo";
import { InstallPwaPrompt } from "@/components/InstallPwaPrompt";
import { AnalyticsGate, CookieConsentBanner } from "@/components/consent";
import { ClientOnly } from "@/components/ClientOnly";
import { Toaster } from "@/components/ui/sonner";
import { ConfirmProvider } from "@/components/ConfirmDialog";
import { logger } from "@/lib/logger";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  logger.error("Route error boundary", error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

/* Applies the theme class before first paint.
 *
 * SSR cannot know the visitor's theme — the choice lives in localStorage and the
 * fallback is a media query, neither of which exists on the server — so the HTML
 * always ships light. Without this the first frame is light for a dark-mode
 * visitor, then snaps: a full-page white flash on every cold load. Running it
 * synchronously in <head>, before the body is parsed, means the class is on
 * <html> by the time anything is painted.
 *
 * Deliberately dependency-free and wrapped in try/catch: it runs before any
 * module loads, and a throw here would abort the rest of the inline scripts.
 * The key and class name are duplicated from lib/theme.ts because nothing is
 * importable at this point — THEME_KEY and DARK_CLASS document that pairing.
 *
 * dangerouslySetInnerHTML is safe here and is the only way to emit a synchronous
 * inline script: the body is a module-scope string literal with no interpolation
 * and no runtime input, so there is nothing for an attacker to reach. Anything
 * read from the visitor (the storage value) is only ever compared, never
 * written back into the DOM. */
const themeScript = `(function(){try{var s=localStorage.getItem("mapvald.theme");var d=s==="dark"||(s!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})();`;

const RootShell = ({ children }: { children: React.ReactNode }): ReactElement => {
  const { i18n } = Route.useRouteContext();
  return (
    /* suppressHydrationWarning is required, not cosmetic. The pre-paint script
     * adds `class="dark"` to this element before React hydrates, so the client
     * DOM legitimately differs from the server HTML — which React reports as a
     * hydration mismatch on every cold load in dark mode. It only suppresses
     * attribute differences on THIS element, not its subtree, so a genuine
     * mismatch anywhere inside still surfaces. The alternative — rendering the
     * class on the server — is impossible: the theme lives in localStorage. */
    <html lang={i18n.language || "en"} suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
};

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
  i18n: I18nInstance;
}>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      /* Fallbacks — every route overrides these via pageSeo(). */
      { title: "Mapvald — Your maps, where you need them. Even off-grid." },
      {
        name: "description",
        content:
          "Overlay georeferenced PDF maps on a live map with your GPS position. Stored on your device, so they work with no signal.",
      },
      /* Globally constant social tags, declared once. Per-page title, description,
       * url and canonical come from pageSeo() in each route's head(). */
      { property: "og:site_name", content: "Mapvald" },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "en" },
      { property: "og:image", content: OG_IMAGE_URL },
      { property: "og:image:width", content: OG_IMAGE_WIDTH },
      { property: "og:image:height", content: OG_IMAGE_HEIGHT },
      { property: "og:image:alt", content: OG_IMAGE_ALT },
      /* summary_large_image, not summary: the card is 1200×630 and the small
       * variant crops it to a thumbnail, wasting the screenshot entirely. */
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: OG_IMAGE_URL },
      { name: "twitter:image:alt", content: OG_IMAGE_ALT },
      { name: "theme-color", content: "#225335" },
      /* Tells the UA both themes are supported, so form controls, scrollbars and
       * the like render dark when we do rather than staying stubbornly light. */
      { name: "color-scheme", content: "light dark" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      {
        name: "apple-mobile-web-app-status-bar-style",
        content: "black-translucent",
      },
      { name: "apple-mobile-web-app-title", content: "Mapvald" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      /* SVG favicon first — modern browsers prefer it; .ico is the legacy fallback. */
      { rel: "icon", href: faviconUrl, type: "image/svg+xml" },
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      {
        rel: "icon",
        href: "/icon-192.png",
        type: "image/png",
        sizes: "192x192",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootComponent() {
  const { queryClient, i18n } = Route.useRouteContext();

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (import.meta.env.PROD) {
      /* Register the service worker — required for the app to be installable
       * (Chrome only offers "Install" when a SW with a fetch handler is active).
       * Production only: the SW caches static assets cache-first, which is safe
       * for content-hashed prod bundles but would serve stale dev files (e.g. the
       * non-hashed /src/styles.css) and mask edits during development. */
      void navigator.serviceWorker.register("/sw.js").catch(() => {
        /* Non-fatal: the app still works, just isn't installable without it. */
      });
    } else {
      /* Dev: tear down any SW left registered from a previous build so it can't
       * keep serving cached assets and hide source changes. */
      void navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) void reg.unregister();
      });
    }
  }, []);

  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <ConfirmProvider>
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <Outlet />
          <ClientOnly>
            {/* Analytics only loads once consent is granted; the banner drives
                that decision. Both are client-only so SSR output stays identical
                for every visitor regardless of their stored choice. */}
            <AnalyticsGate />
            <CookieConsentBanner />
            <InstallPwaPrompt />
          </ClientOnly>
          <Toaster />
        </ConfirmProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );
}
