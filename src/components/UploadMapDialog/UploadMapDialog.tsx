import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { ResponsiveDialog } from "../ResponsiveDialog";
import { Button } from "../ui/button";
import { FileWarning } from "lucide-react";
import { useFileUpload } from "./hooks/useFileUpload";
import { UploadDropZone } from "./components/UploadDropZone";
import type { UploadMapDialogProps } from "./UploadMapDialog.types";

/* Upload-a-GeoPDF dialog. A presentational shell around useFileUpload (the state
 * machine) and UploadDropZone (the drag/drop UI). */
export const UploadMapDialog = ({
  open,
  onOpenChange,
  onUploaded,
}: UploadMapDialogProps): ReactElement => {
  const { t } = useTranslation();
  const { error, errorHint, progress, progressLabel, progressMeasurable, busy, handleFile, reset } =
    useFileUpload({
      onUploaded,
      onOpenChange,
    });

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(o): void => {
        onOpenChange(o);
        if (!o) reset();
      }}
      id="UploadMapDialog"
      title={t("upload")}
      description={t("uploadDescription")}
      footer={
        <Button variant="ghost" onClick={(): void => onOpenChange(false)}>
          {t("actions.close")}
        </Button>
      }
    >
      <UploadDropZone
        busy={busy}
        progressLabel={progressLabel}
        progress={progress}
        progressMeasurable={progressMeasurable}
        onFile={handleFile}
      />

      {error && (
        <div
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          role="alert"
          data-testid="upload-error"
        >
          <FileWarning className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-1">
            <p className="font-medium">{error}</p>
            {errorHint && <p className="text-xs text-destructive/80">{errorHint}</p>}
          </div>
        </div>
      )}
    </ResponsiveDialog>
  );
};
