import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { StoredMap } from "@/types/GeoPdf.types";
import { MapThumb } from "./MapThumb";

interface MapCardProps {
  map: StoredMap;
  /* Opening the map takes a moment on a large tiled chart. */
  activating: boolean;
  /* Disabled because a *different* card is opening. */
  otherActivating: boolean;
  onActivate: () => void;
  onRename: () => void;
  onDelete: () => void;
}

/* One stored map in the library grid: thumbnail, name, size, and the three things
 * you can do with it.
 *
 * Activate is the primary and takes the width; rename and delete are icon
 * buttons beside it. Each carries an aria-label, because on a grid of cards a
 * row of unlabelled glyphs is indistinguishable per card to a screen reader. */
export const MapCard = ({
  map,
  activating,
  otherActivating,
  onActivate,
  onRename,
  onDelete,
}: MapCardProps): ReactElement => {
  const { t } = useTranslation();

  return (
    <Card className="overflow-hidden" data-testid="map-card">
      <CardContent className="p-3">
        <MapThumb map={map} />

        <div className="mt-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-display text-base font-medium" data-testid="map-card-name">
              {map.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {(map.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-1">
          <Button
            size="sm"
            onClick={onActivate}
            className="flex-1"
            loading={activating}
            disabled={otherActivating}
            data-testid="map-activate"
          >
            {t("activate")}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={t("actions.rename")}
            onClick={onRename}
            data-testid="map-rename"
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={t("actions.delete")}
            onClick={onDelete}
            data-testid="map-delete"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
