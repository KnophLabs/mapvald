import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";

import { ResponsiveDialog } from "@/components/ResponsiveDialog";
import type { StoredMap } from "@/types/GeoPdf.types";

interface OverlayPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /* Already filtered to maps not currently on screen — offering one that is
   * would silently do nothing. */
  maps: StoredMap[];
  onPick: (map: StoredMap) => void;
}

/* Pick another stored map to stack on the active one.
 *
 * useActiveMap.openOverlayPicker has already filtered out the maps on screen, so
 * this deals only with the choice. */
export const OverlayPickerDialog = ({
  open,
  onOpenChange,
  maps,
  onPick,
}: OverlayPickerDialogProps): ReactElement => {
  const { t } = useTranslation();

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      id="OverlayPickerDialog"
      title={t("pickOverlay")}
      description={t("addOverlay")}
    >
      {maps.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noOtherMaps")}</p>
      ) : (
        <ul className="scrollbar-slim max-h-80 space-y-2 overflow-auto">
          {maps.map((map) => (
            <li key={map.id}>
              <button
                type="button"
                onClick={(): void => onPick(map)}
                data-testid={`overlay-option-${map.id}`}
                className="flex w-full items-center justify-between rounded-lg border border-border bg-card p-3 text-left hover:bg-muted"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{map.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(map.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB
                  </p>
                </div>
                <Plus className="h-4 w-4 shrink-0 text-primary" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </ResponsiveDialog>
  );
};
