import { useEffect, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { useRouterState } from "@tanstack/react-router";
import { Download, Share, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { usePwaInstall } from "@/hooks/usePwaInstall";

const DISMISS_KEY = "mapvald.install.dismissedAt";
const DISMISS_DAYS = 14;
/* Only nudge inside the app — the landing page has its own install section. */
const APP_ROUTES = ["/app", "/dashboard", "/settings"];

const isInIframe = (): boolean => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
};

const wasRecentlyDismissed = (): boolean => {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return false;
    return Date.now() - ts < DISMISS_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
};

/* Subtle bottom-right "install" toast shown on app routes. Install state comes
 * from usePwaInstall; this component owns the toast UX + 14-day dismissal. */
export const InstallPwaPrompt = (): ReactElement | null => {
  const { t } = useTranslation();
  const { canInstall, isStandalone, isIos, promptInstall } = usePwaInstall();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [dismissed, setDismissed] = useState<boolean>(false);
  const [iosReady, setIosReady] = useState<boolean>(false);

  /* iOS has no prompt event — surface the manual hint after a short delay so it
     doesn't fight the page's first paint. */
  useEffect(() => {
    if (!isIos || isStandalone) return;
    const timer = window.setTimeout(() => setIosReady(true), 4000);
    return (): void => window.clearTimeout(timer);
  }, [isIos, isStandalone]);

  const onAppRoute = APP_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`));
  const showIos = isIos && iosReady && !isStandalone;
  const visible =
    onAppRoute && !dismissed && !isInIframe() && !wasRecentlyDismissed() && (canInstall || showIos);

  if (!visible) return null;

  const dismiss = (): void => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    setDismissed(true);
  };

  const handleInstall = async (): Promise<void> => {
    const outcome = await promptInstall();
    setDismissed(true);
    if (outcome !== "accepted") dismiss();
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      data-testid="install-toast"
      className="fixed inset-x-0 bottom-0 z-[1200] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-4 sm:left-auto sm:right-4 sm:max-w-sm sm:px-0 animate-in slide-in-from-bottom-4 fade-in-0 duration-300"
    >
      <div className="relative rounded-2xl border bg-background/95 p-4 shadow-2xl backdrop-blur">
        <button
          type="button"
          onClick={dismiss}
          aria-label={t("install.dismiss")}
          className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex items-start gap-3 pr-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {showIos ? <Share className="h-5 w-5" /> : <Download className="h-5 w-5" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">{t("install.title")}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {showIos ? t("install.iosBody") : t("install.body")}
            </p>
            {!showIos && (
              <div className="mt-3 flex gap-2">
                <Button size="sm" onClick={() => void handleInstall()}>
                  {t("install.install")}
                </Button>
                <Button size="sm" variant="ghost" onClick={dismiss}>
                  {t("install.later")}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstallPwaPrompt;
