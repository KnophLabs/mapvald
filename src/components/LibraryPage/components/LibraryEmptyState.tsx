import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/* The library with nothing in it.
 *
 * A dashed border rather than a solid card: it reads as a space waiting to be
 * filled instead of a card that failed to load. The upload action repeats here
 * because an empty grid is exactly where someone is looking for it, and the
 * header button is a long way from where their eyes are. */
export const LibraryEmptyState = ({ onUpload }: { onUpload: () => void }): ReactElement => {
  const { t } = useTranslation();

  return (
    <Card className="border-dashed" data-testid="no-maps">
      <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
        <p className="font-display text-lg">{t("noMapsYet")}</p>
        <p className="text-sm text-muted-foreground">{t("noMapsHint")}</p>
        <Button className="mt-4" onClick={onUpload} data-testid="dashboard-upload-empty">
          {t("upload")}
        </Button>
      </CardContent>
    </Card>
  );
};
