import type { ParsedGeoPdf, GeoBounds, MapTile, TileGrid } from "../types/GeoPdf.types";
import {
  PDFDocument,
  PDFName,
  PDFArray,
  PDFDict,
  PDFNumber,
  PDFString,
  PDFHexString,
} from "pdf-lib";
import { logger } from "./logger";
import { computeUploadBudget } from "./uploadBudget";
import { UploadError } from "./uploadErrors";
import {
  DEFAULT_TILE_SIZE,
  chooseTileScale,
  gridDimensions,
  tileBounds,
  tileRects,
} from "./tileGrid";
import {
  boundsForView,
  cornersFromExtent,
  cornersFromLpts,
  fitGeoTransform,
  isPlausibleBounds,
  normaliseRect,
  type GeoTransform,
  type PdfRect,
} from "./geoPdfParser.utils";

/* Browser-only PDF parsing using pdf.js. Lazy-load so SSR never imports it. */

interface PdfJsPage {
  view: number[];
  getViewport: (opts: { scale: number }) => { width: number; height: number };
  render: (opts: {
    canvasContext: CanvasRenderingContext2D;
    viewport: { width: number; height: number };
    /* 2×3 affine [a,b,c,d,e,f] applied before the viewport transform. We use it
     * to translate the page so only one tile's region lands on a tile-sized
     * canvas — the rest is clipped, keeping the memory peak to one tile. */
    transform?: number[];
  }) => { promise: Promise<void> };
  _pageInfo?: { ref: unknown };
}

interface PdfJsDoc {
  numPages: number;
  getPage: (n: number) => Promise<PdfJsPage>;
}

const loadPdfJs = async (): Promise<{
  getDocument: (opts: { data: ArrayBuffer }) => { promise: Promise<PdfJsDoc> };
}> => {
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  (
    pdfjs as unknown as { GlobalWorkerOptions: { workerSrc: string } }
  ).GlobalWorkerOptions.workerSrc = (worker as unknown as { default: string }).default;
  return pdfjs as unknown as {
    getDocument: (opts: { data: ArrayBuffer }) => {
      promise: Promise<PdfJsDoc>;
    };
  };
};

const canvasToBlob = (
  canvas: HTMLCanvasElement,
  type = "image/png",
  quality?: number,
): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Failed to encode canvas"));
      },
      type,
      quality,
    );
  });

/* Renders one region of a pdf.js page onto a freshly-allocated canvas and encodes
 * it to a Blob. `viewport` is the FULL-page viewport at the chosen scale; the
 * transform shifts the page so the rectangle at (offsetX, offsetY) sized
 * (widthPx × heightPx) lands at the canvas origin and everything else is clipped.
 * The canvas backing store is released before returning, so peak memory is one
 * region regardless of the full page size. */
const renderRegionToBlob = async (
  page: PdfJsPage,
  viewport: { width: number; height: number },
  offsetX: number,
  offsetY: number,
  widthPx: number,
  heightPx: number,
  type: string,
  quality?: number,
): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new UploadError("render_failed", "No 2d context");
    await page.render({
      canvasContext: ctx,
      viewport,
      transform: [1, 0, 0, 1, -offsetX, -offsetY],
    }).promise;
    return await canvasToBlob(canvas, type, quality);
  } finally {
    /* Release the backing store immediately (don't wait for GC). */
    canvas.width = 0;
    canvas.height = 0;
  }
};

/* A retina-sized thumbnail rendered directly from the vector page at a small
 * scale (crisper and lighter than downscaling a huge raster). */
const renderThumbnail = async (page: PdfJsPage, maxDim = 1600): Promise<Blob> => {
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(maxDim / Math.max(base.width, base.height, 1), 6);
  const viewport = page.getViewport({ scale });
  const w = Math.max(1, Math.ceil(viewport.width));
  const h = Math.max(1, Math.ceil(viewport.height));
  return renderRegionToBlob(page, viewport, 0, 0, w, h, "image/jpeg", 0.92);
};

/* Attempt to extract georeferencing from a PDF page.
 * GeoPDFs commonly use either:
 *  - VP (viewport) array containing a Measure dict with GPTS / BBOX / GCS.
 *  - LGIDict (legacy GeoPDF) with Projection + Neatline + Registration.
 * pdf.js doesn't expose these as a typed API, so we walk the raw page dict.
 */
const numbersFromArray = (arr: PDFArray | undefined): number[] => {
  if (!arr) return [];
  const out: number[] = [];
  for (let i = 0; i < arr.size(); i++) {
    const v = arr.lookup(i);
    if (v instanceof PDFNumber) out.push(v.asNumber());
  }
  return out;
};

const stringFromObj = (obj: unknown): string | null => {
  if (obj instanceof PDFString || obj instanceof PDFHexString) return obj.decodeText();
  if (obj instanceof PDFName) return obj.asString().replace(/^\//, "");
  return null;
};

/* GPTS pairs are (latitude, longitude) — always geographic degrees, even when the
 * viewport's GCS is a projected system. */
const pointsFromGpts = (gpts: number[]): Array<{ lat: number; lon: number }> | null => {
  if (gpts.length < 6 || gpts.length % 2 !== 0) return null;
  const pts: Array<{ lat: number; lon: number }> = [];
  for (let i = 0; i < gpts.length; i += 2) {
    pts.push({ lat: gpts[i], lon: gpts[i + 1] });
  }
  if (pts.some((p) => !Number.isFinite(p.lat) || !Number.isFinite(p.lon))) return null;
  if (pts.some((p) => Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180)) return null;
  return pts;
};

/* The page→geo mapping for one viewport. Prefers the precise BBox+LPTS geometry
 * and degrades to "the GPTS quad fills the BBox" if LPTS is absent or doesn't fit
 * (e.g. a rotated map), which is the pre-existing assumption. */
const transformForViewport = (
  bbox: PdfRect,
  lpts: number[],
  gpts: Array<{ lat: number; lon: number }>,
): GeoTransform | null => {
  const located = cornersFromLpts(bbox, lpts, gpts);
  const fitted = located ? fitGeoTransform(located) : null;
  return fitted ?? fitGeoTransform(cornersFromExtent(bbox, gpts));
};

/* Walk page dict for OGC/ISO 32000-2 GeoPDF: page → VP[] → Measure (Subtype GEO) → GPTS.
 * Also supports legacy LGIDict.GPTS (TerraGo / Adobe GeoPDF).
 *
 * Returns the affine page→geo mapping rather than an extent, because the GPTS
 * corners locate the viewport's BBox — which is not necessarily the page. The
 * caller evaluates this over the rectangle pdf.js actually renders.
 *
 * Exported for tests/integration/geopdf-georef.test.ts: this half of the parser
 * is pure pdf-lib + arithmetic, so it runs against real PDF bytes under Node,
 * while parseGeoPdf as a whole needs a browser canvas. */
export const extractGeorefFromPdfBytes = async (
  bytes: ArrayBuffer,
): Promise<GeoTransform | null> => {
  try {
    const doc = await PDFDocument.load(bytes, {
      updateMetadata: false,
      throwOnInvalidObject: false,
    });
    const pages = doc.getPages();
    if (pages.length === 0) return null;
    const node = pages[0].node;

    /* Fallback rect when a viewport omits BBox (spec default is the whole page).
     * pdf-lib's getCropBox() falls back to the MediaBox when no CropBox is set. */
    const crop = pages[0].getCropBox();
    const pageRect = normaliseRect([crop.x, crop.y, crop.x + crop.width, crop.y + crop.height]);

    /* --- Modern: VP / Measure --- */
    const vp = node.lookup(PDFName.of("VP"));
    if (vp instanceof PDFArray) {
      for (let i = 0; i < vp.size(); i++) {
        const viewport = vp.lookup(i);
        if (!(viewport instanceof PDFDict)) continue;
        const measure = viewport.lookup(PDFName.of("Measure"));
        if (!(measure instanceof PDFDict)) continue;
        const subtype = stringFromObj(measure.lookup(PDFName.of("Subtype")));
        if (subtype && subtype.toUpperCase() !== "GEO") continue;
        const gptsRaw = measure.lookup(PDFName.of("GPTS"));
        if (!(gptsRaw instanceof PDFArray)) continue;
        const gpts = pointsFromGpts(numbersFromArray(gptsRaw));
        if (!gpts) continue;

        /* BBox is the page region this viewport georeferences — frequently NOT
         * the page. On a page cropped out of a taller map frame it even extends
         * past the page edge, which is the whole reason we can't treat the GPTS
         * extent as the page's extent. */
        const bboxRaw = viewport.lookup(PDFName.of("BBox"));
        const bbox =
          (bboxRaw instanceof PDFArray ? normaliseRect(numbersFromArray(bboxRaw)) : null) ??
          pageRect;
        if (!bbox) continue;

        const lptsRaw = measure.lookup(PDFName.of("LPTS"));
        const lpts = lptsRaw instanceof PDFArray ? numbersFromArray(lptsRaw) : [];
        const t = transformForViewport(bbox, lpts, gpts);
        if (t) return t;
      }
    }

    /* --- Legacy: LGIDict --- */
    const lgi = node.lookup(PDFName.of("LGIDict"));
    const lgiDicts: PDFDict[] = [];
    if (lgi instanceof PDFArray) {
      for (let i = 0; i < lgi.size(); i++) {
        const d = lgi.lookup(i);
        if (d instanceof PDFDict) lgiDicts.push(d);
      }
    } else if (lgi instanceof PDFDict) {
      lgiDicts.push(lgi);
    }
    for (const d of lgiDicts) {
      const gptsRaw = d.lookup(PDFName.of("GPTS"));
      if (!(gptsRaw instanceof PDFArray) || !pageRect) continue;
      const gpts = pointsFromGpts(numbersFromArray(gptsRaw));
      if (!gpts) continue;
      /* LGIDict has no LPTS; Neatline is in page space and would need CTM math to
       * convert, so the GPTS quad is assumed to fill the page. */
      const t = fitGeoTransform(cornersFromExtent(pageRect, gpts));
      if (t) return t;
    }

    return null;
  } catch (e) {
    logger.warn("pdf-lib introspection failed", { error: e });
    return null;
  }
};

/* Stable progress step keys. The UI translates these (see parseProgress.* in
 * the locales) so progress text is localized like the rest of the upload flow —
 * the parser stays UI-agnostic and emits no display strings. */
export type ParseProgressKey =
  | "reading"
  | "georef"
  | "loading"
  | "rendering"
  | "tiling"
  | "encoding"
  | "thumbnail"
  | "route"
  | "basemap"
  | "done";

export interface ParseProgress {
  pct: number;
  key: ParseProgressKey;
  /* Whether `pct` is a real measurement or a waypoint.
   *
   * Only tiling knows its own fraction — it counts rectangles as it renders
   * them. Every other step reports a fixed number on entry (5, 20, 40, 60…) as
   * a rough position in the whole job, then does work of unknown duration. The
   * bar therefore jumps and stalls, and on a large PDF the georeference step can
   * sit at 20% for several seconds looking hung.
   *
   * Callers should run an indeterminate bar when this is false: honest motion
   * beats a number that is not measuring anything. */
  measurable: boolean;
}

export const parseGeoPdf = async (
  file: File,
  onProgress?: (p: ParseProgress) => void,
): Promise<ParsedGeoPdf> => {
  const report = (pct: number, key: ParseProgressKey, measurable = false): void => {
    onProgress?.({ pct, key, measurable });
  };

  /* Preflight: validate file type before any heavy work */
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    throw new Error("Only PDF files are supported.");
  }

  /* Device-aware budget: render resolution + raster format scale down for large
   * files so the memory peak stays survivable on phones. */
  const budget = computeUploadBudget(file.size);

  /* Extract georef from its own buffer, then read a fresh buffer for pdf.js.
   * pdf.js detaches the ArrayBuffer it's given, and we never want two full-size
   * copies of a 100 MB+ file alive at once — so the georef buffer goes out of
   * scope (GC-eligible) before the render buffer is read. */
  report(5, "reading");
  report(20, "georef");
  let georef: GeoTransform | null = null;
  {
    const georefBuffer = await file.arrayBuffer();
    georef = await extractGeorefFromPdfBytes(georefBuffer);
  }

  report(40, "loading");
  const pdfBytes = await file.arrayBuffer();
  const pdfjs = await loadPdfJs();
  const doc = await pdfjs.getDocument({ data: pdfBytes }).promise;
  const page = await doc.getPage(1);

  /* The raster covers exactly the page's view box, so that — not the viewport's
   * BBox — is the rectangle to resolve to lat/lon. On a page cropped out of a
   * taller map frame the two differ, and using the BBox extent here is what
   * stretched the overlay northwards. */
  const view = normaliseRect(page.view ?? []);
  const projected = georef && view ? boundsForView(georef, view) : null;
  const bounds = projected && isPlausibleBounds(projected) ? projected : null;
  if (georef && !bounds) {
    logger.warn("georef produced implausible bounds; falling back to manual alignment", {
      view,
      projected,
    });
  }

  /* Render the page as a grid of small tiles rather than one big raster. Peak
   * memory is a single tile-canvas (~4 MB) regardless of the full resolution, so
   * we can render at a higher long-edge for a crisper map without the mobile
   * OOM crash the single-canvas path caused. */
  report(60, "rendering");
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = chooseTileScale(baseViewport.width, baseViewport.height, {
    targetLongEdgePx: budget.tileTargetLongEdgePx,
    maxTotalPx: budget.maxTotalPx,
    maxTiles: budget.maxTiles,
    tileSize: DEFAULT_TILE_SIZE,
  });
  const viewport = page.getViewport({ scale });
  const widthPx = Math.ceil(viewport.width);
  const heightPx = Math.ceil(viewport.height);

  const mapBounds: GeoBounds = bounds ?? { north: 0, south: 0, east: 0, west: 0 };
  /* Choose the tile format so higher resolution stays storage-friendly: encode as
   * near-lossless JPEG when the render is large (>24 MP) OR the source file is big
   * (budget.rasterFormat, derived from file size — a big source is likely detailed
   * / photographic, which balloons as PNG). Small, simple maps stay lossless PNG. */
  const megapixels = (widthPx * heightPx) / 1_000_000;
  const format: "jpeg" | "png" = budget.rasterFormat === "jpeg" || megapixels > 24 ? "jpeg" : "png";
  const mime = format === "jpeg" ? "image/jpeg" : "image/png";
  const quality = format === "jpeg" ? budget.rasterQuality : undefined;

  const rects = tileRects(widthPx, heightPx, DEFAULT_TILE_SIZE);
  const { cols, rows } = gridDimensions(widthPx, heightPx, DEFAULT_TILE_SIZE);
  const tiles: MapTile[] = [];

  try {
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      const blob = await renderRegionToBlob(
        page,
        viewport,
        r.x,
        r.y,
        r.widthPx,
        r.heightPx,
        mime,
        quality,
      );
      tiles.push({
        row: r.row,
        col: r.col,
        x: r.x,
        y: r.y,
        widthPx: r.widthPx,
        heightPx: r.heightPx,
        bounds: tileBounds(r, widthPx, heightPx, mapBounds),
        blob,
      });
      /* Spread the render band (60→90%) over the tiles so the bar keeps moving
       * instead of freezing on one long synchronous render. Starts at the 60%
       * "rendering" milestone so progress never jumps backwards. */
      report(60 + Math.round(30 * ((i + 1) / rects.length)), "tiling", true);
    }
  } catch (e) {
    throw e instanceof UploadError
      ? e
      : new UploadError("render_failed", e instanceof Error ? e.message : undefined);
  }

  let thumbnail: Blob;
  try {
    report(95, "thumbnail");
    thumbnail = await renderThumbnail(page);
  } catch (e) {
    throw e instanceof UploadError
      ? e
      : new UploadError("decode_failed", e instanceof Error ? e.message : undefined);
  }

  report(100, "done", true);

  const grid: TileGrid = {
    tileSize: DEFAULT_TILE_SIZE,
    cols,
    rows,
    fullWidthPx: widthPx,
    fullHeightPx: heightPx,
    format,
    tiles,
  };

  return {
    tiles: grid,
    thumbnail,
    bounds: mapBounds,
    hasGeoref: bounds !== null,
    widthPx,
    heightPx,
  };
};
