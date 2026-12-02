import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { type ParseProgress } from "../../../lib/geoPdfParser";
import { parseMapFile, isSupportedMapFile } from "../../../lib/mapImport";
import { logger } from "../../../lib/logger";
import { computeUploadBudget } from "../../../lib/uploadBudget";
import { classifyUploadError } from "../../../lib/uploadErrors";
import { useConfirm } from "../../ConfirmDialog";
import { UploadPhase, type UploadMapDialogProps } from "../UploadMapDialog.types";

const MB = 1024 * 1024;

export interface FileUpload {
  phase: UploadPhase;
  error: string | null;
  /* Optional second line under the error with a suggested next step. */
  errorHint: string | null;
  progress: number;
  progressLabel: string;
  /* False while the current step's percentage is a waypoint rather than a
   * measurement — the dialog runs an indeterminate bar instead. */
  progressMeasurable: boolean;
  busy: boolean;
  handleFile: (file: File) => Promise<void>;
  reset: () => void;
}

interface UseFileUploadParams {
  onUploaded: UploadMapDialogProps["onUploaded"];
  onOpenChange: UploadMapDialogProps["onOpenChange"];
}

/* Drives the upload state machine: validate (PDF + size) → parse the GeoPDF with
 * progress → hand the result back and close. Owns all upload state so the dialog
 * shell stays presentational.
 *
 * Large-file handling is two-layered: a device-aware HARD ceiling rejects files
 * we can't process before any parsing (a phone OOM-crash can't be caught once it
 * happens), and any recoverable failure during parsing is mapped to a meaningful
 * message rather than surfacing raw or as a generic error page. */
export const useFileUpload = ({ onUploaded, onOpenChange }: UseFileUploadParams): FileUpload => {
  const { t } = useTranslation();
  const confirm = useConfirm();
  const [phase, setPhase] = useState<UploadPhase>(UploadPhase.Idle);
  const [error, setError] = useState<string | null>(null);
  const [errorHint, setErrorHint] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [progressLabel, setProgressLabel] = useState<string>("");
  const [progressMeasurable, setProgressMeasurable] = useState<boolean>(false);

  const reset = useCallback((): void => {
    setPhase(UploadPhase.Idle);
    setError(null);
    setErrorHint(null);
    setProgress(0);
    setProgressLabel("");
    setProgressMeasurable(false);
  }, []);

  const fail = useCallback((message: string, hint: string | null = null): void => {
    setPhase(UploadPhase.Error);
    setError(message);
    setErrorHint(hint);
  }, []);

  const handleFile = useCallback(
    async (file: File): Promise<void> => {
      setError(null);
      setErrorHint(null);
      if (!isSupportedMapFile(file)) {
        fail(t("notPdf"));
        return;
      }

      const budget = computeUploadBudget(file.size);

      /* Hard ceiling: refuse before parsing so we never trigger the uncatchable
       * OOM crash. This is the crash-prevention guard. */
      if (file.size > budget.hardMaxBytes) {
        fail(
          t("fileTooBigBody", {
            sizeMb: Math.round(file.size / MB),
            maxMb: Math.round(budget.hardMaxBytes / MB),
          }),
          t("uploadTooBigHint"),
        );
        return;
      }

      /* Soft warn: allowed, but big enough to be worth a heads-up. */
      if (file.size > budget.softWarnBytes) {
        const ok = await confirm({
          title: t("largeFileTitle"),
          description: t("largeFileWarn", { sizeMb: Math.round(file.size / MB) }),
          confirmLabel: t("continue"),
          cancelLabel: t("actions.cancel"),
        });
        if (!ok) return;
      }

      try {
        setPhase(UploadPhase.Reading);
        setProgress(0);
        const parsed = await parseMapFile(file, (p: ParseProgress) => {
          setProgress(p.pct);
          setProgressMeasurable(p.measurable);
          /* The parser emits a stable step key; translate it here so progress
           * text is localized like the rest of the upload UI. */
          setProgressLabel(t(`parseProgress.${p.key}`));
        });
        setPhase(UploadPhase.Done);
        onUploaded(parsed, file.name.replace(/\.(pdf|gpx)$/i, ""), file.size);
        onOpenChange(false);
        reset();
      } catch (err) {
        logger.error("Failed to parse map file", err);
        const code = classifyUploadError(err);
        if (code === "storage_full") {
          fail(t("storageFull"));
        } else if (code === "no_track") {
          fail(t("gpxNoTrack"));
        } else if (code === "too_large") {
          /* Slipped past the ceiling and hit memory pressure mid-render. */
          fail(t("renderFailed"), t("uploadTooBigHint"));
        } else {
          fail(t("renderFailed"));
        }
      }
    },
    [confirm, fail, onOpenChange, onUploaded, reset, t],
  );

  const busy = phase === UploadPhase.Reading || phase === UploadPhase.Rendering;

  return {
    phase,
    error,
    errorHint,
    progress,
    progressLabel,
    progressMeasurable,
    busy,
    handleFile,
    reset,
  };
};
