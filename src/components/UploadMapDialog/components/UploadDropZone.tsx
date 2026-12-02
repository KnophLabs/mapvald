import { useState, type DragEvent, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Upload, Loader2 } from "lucide-react";
import { SUPPORTED_MAP_ACCEPT } from "../../../lib/mapImport";
import { Progress } from "../../ui/progress";

interface UploadDropZoneProps {
  busy: boolean;
  progressLabel: string;
  /* 0-100. Only meaningful when `progressMeasurable` is true. */
  progress: number;
  /* False while the percentage is a waypoint rather than a measurement, in which
   * case the bar runs indeterminate and no figure is shown. */
  progressMeasurable: boolean;
  onFile: (file: File) => void;
}

/* Drag-and-drop + click-to-pick file zone. Disabled while a parse is in flight.
 *
 * The busy state lives entirely in here — spinner, stage name and bar — rather
 * than being split between the zone and a row beneath it. Parsing a GeoPDF is
 * slow enough that silence reads as a hang, so it names the step it is on; and
 * having the label in one place stops it being announced twice. */
export const UploadDropZone = ({
  busy,
  progressLabel,
  progress,
  progressMeasurable,
  onFile,
}: UploadDropZoneProps): ReactElement => {
  const { t } = useTranslation();
  const [dragOver, setDragOver] = useState<boolean>(false);

  const handleDrop = (e: DragEvent<HTMLLabelElement>): void => {
    if (busy) return;
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  return (
    <label
      id="UploadMapDropZone"
      htmlFor={busy ? undefined : "UploadMapFileInput"}
      onDragOver={(e: DragEvent<HTMLLabelElement>): void => {
        if (busy) return;
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={(): void => setDragOver(false)}
      onDrop={handleDrop}
      className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
        busy
          ? "cursor-not-allowed border-muted bg-muted/30 opacity-60"
          : dragOver
            ? "cursor-pointer border-primary bg-primary/5"
            : "cursor-pointer border-border bg-secondary/50"
      }`}
    >
      {busy ? (
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      ) : (
        <Upload className="h-8 w-8 text-primary" />
      )}
      <p className="text-sm text-muted-foreground">
        {busy ? progressLabel || t("processing") : t("uploadHint")}
      </p>
      {busy && (
        <div className="w-full max-w-70">
          {progressMeasurable ? (
            <>
              <p className="mb-1.5 text-center text-xs tabular-nums text-muted-foreground">
                {Math.round(progress)}%
              </p>
              <Progress value={progress} />
            </>
          ) : (
            /* No figure: showing "20%" through several seconds of georeferencing
               reads as a stall. The sliding segment is honest about not knowing
               how long is left — the same treatment the cloud download uses when
               it has no byte total (see styles.css). */
            <div
              className="relative h-2 w-full overflow-hidden rounded-full bg-primary/20"
              role="progressbar"
              aria-label={progressLabel || t("processing")}
              data-testid="upload-progress-indeterminate"
            >
              <div className="mapvald-indeterminate-bar bg-primary" />
            </div>
          )}
        </div>
      )}
      {!busy && (
        <input
          id="UploadMapFileInput"
          type="file"
          accept={SUPPORTED_MAP_ACCEPT}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          aria-label={t("upload")}
          onChange={(e): void => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
          }}
        />
      )}
    </label>
  );
};
