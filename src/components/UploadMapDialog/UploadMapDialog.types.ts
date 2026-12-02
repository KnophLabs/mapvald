import type { ParsedGeoPdf } from "../../types/GeoPdf.types";

export interface UploadMapDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploaded: (parsed: ParsedGeoPdf, fileName: string, fileSizeBytes: number) => void;
}

export enum UploadPhase {
  Idle = "IDLE",
  Reading = "READING",
  Rendering = "RENDERING",
  Done = "DONE",
  Error = "ERROR",
}
