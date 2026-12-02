import type { ParsedGeoPdf } from "../types/GeoPdf.types";
import { parseGeoPdf, type ParseProgress } from "./geoPdfParser";
import { parseGpx } from "./gpxParser";

/* Single source of truth for what the upload picker accepts and how a chosen
 * file is parsed. Both GeoPDF and GPX produce the same ParsedGeoPdf shape, so
 * everything downstream (storage, cloud sync, overlay) is format-agnostic. */

export const SUPPORTED_MAP_ACCEPT = "application/pdf,.pdf,application/gpx+xml,application/xml,.gpx";

const hasExt = (file: File, ext: string): boolean => file.name.toLowerCase().endsWith(ext);

export const isGpxFile = (file: File): boolean =>
  hasExt(file, ".gpx") || file.type === "application/gpx+xml";

export const isPdfFile = (file: File): boolean =>
  hasExt(file, ".pdf") || file.type === "application/pdf";

export const isSupportedMapFile = (file: File): boolean => isPdfFile(file) || isGpxFile(file);

/* Dispatches to the right parser by file kind. GPX is checked first because a
 * .gpx file's MIME type is often empty or a generic xml type. */
export const parseMapFile = (
  file: File,
  onProgress?: (p: ParseProgress) => void,
): Promise<ParsedGeoPdf> =>
  isGpxFile(file) ? parseGpx(file, onProgress) : parseGeoPdf(file, onProgress);
