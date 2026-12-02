import type { ParsedGeoPdf } from "@/types/GeoPdf.types";

/* Re-exported from MainMapView, which owns the shape: the map page and the
 * Leaflet canvas have to agree on it, and it belongs with the thing that
 * renders it. Named here so the page's own modules import from one place. */
export { type ActiveMapState } from "@/components/MainMapView";

/* A parsed map waiting on manual alignment, because it carried no georeference
 * of its own. Held aside rather than saved: without an extent there is nothing
 * meaningful to write, and the user may cancel. */
export interface PendingAlignment {
  parsed: ParsedGeoPdf;
  fileName: string;
  fileSizeBytes: number;
}
