import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Download, Share } from "lucide-react";
import { Button } from "../ui/button";
import { usePwaInstall } from "../../hooks/usePwaInstall";

/* Landing-page "install the app" block. Renders only when install is actually
 * possible, and disappears once the app is installed / running standalone — so
 * users who closed the toast still have a way in, and it self-removes after. */
export const InstallSection = (): ReactElement | null => {
  const { t } = useTranslation();
  const { canInstall, isStandalone, isIos, installed, promptInstall } = usePwaInstall();

  if (installed || isStandalone) return null;
  if (!canInstall && !isIos) return null;

  return (
    <section id="InstallSection" className="border-t border-border bg-card/40">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-20">
        <div className="flex flex-col items-start gap-6 rounded-2xl border border-border bg-background p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              {isIos ? <Share className="h-6 w-6" /> : <Download className="h-6 w-6" />}
            </div>
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight">
                {t("install.title")}
              </h2>
              <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                {isIos ? t("install.iosBody") : t("install.body")}
              </p>
            </div>
          </div>
          {canInstall && (
            <Button
              size="lg"
              data-testid="install-section-button"
              className="shrink-0"
              onClick={() => void promptInstall()}
            >
              <Download className="mr-2 h-4 w-4" />
              {t("install.install")}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
};
