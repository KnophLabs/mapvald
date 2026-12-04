/* Builds tiny synthetic OGC/ISO 32000-2 GeoPDFs in memory.
 *
 * The real GeoPDFs this app imports are 17-22 MB, so committing one per
 * georeferencing shape isn't practical. These fixtures carry the same VP /
 * Measure / GPTS / LPTS / BBox structure a real ArcGIS export does — which is all
 * the georef extraction reads — at a few KB, and let a test state the page-vs-BBox
 * geometry it's exercising right next to the assertion.
 *
 * Shared by tests/integration/geopdf-georef.test.ts (parses the bytes directly)
 * and tests/e2e/02-maps/02-10-georef-crop.spec.ts (writes one to a temp file and
 * uploads it through the real browser pipeline). */

import { PDFDocument, PDFName, PDFString, rgb } from "pdf-lib";

export interface GeoPdfSpec {
  pageWidth: number;
  pageHeight: number;
  /* The viewport's BBox in PDF user space: [x0, y0, x1, y1]. NOT necessarily the
   * page — an ArcGIS layout whose page crops a taller map frame emits a BBox
   * taller than the page. */
  bbox: [number, number, number, number];
  /* Latitude/longitude pairs: [lat0, lon0, lat1, lon1, ...]. */
  gpts: number[];
  /* Fractions of `bbox` locating each GPTS pair: [u0, v0, u1, v1, ...]. Omit to
   * emit no LPTS (exercises the spec's "GPTS quad is the BBox" default). */
  lpts?: number[];
}

export const buildGeoPdf = async (spec: GeoPdfSpec): Promise<Uint8Array> => {
  const doc = await PDFDocument.create();
  const page = doc.addPage([spec.pageWidth, spec.pageHeight]);
  const ctx = doc.context;

  /* Something opaque to rasterise, so the browser pipeline has real content to
   * tile rather than a blank page. A band across the top doubles as a visual cue
   * for which end of the page is north. */
  page.drawRectangle({
    x: 0,
    y: 0,
    width: spec.pageWidth,
    height: spec.pageHeight,
    color: rgb(0.85, 0.92, 0.85),
  });
  page.drawRectangle({
    x: 0,
    y: spec.pageHeight * 0.9,
    width: spec.pageWidth,
    height: spec.pageHeight * 0.1,
    color: rgb(0.2, 0.4, 0.8),
  });

  const measure = ctx.obj({
    Type: "Measure",
    Subtype: "GEO",
    GPTS: spec.gpts,
    GCS: ctx.obj({ Type: "PROJCS", EPSG: 3857 }),
    ...(spec.lpts ? { LPTS: spec.lpts } : {}),
  });

  const viewport = ctx.obj({
    Type: "Viewport",
    BBox: spec.bbox,
    Name: PDFString.of("Layer"),
    Measure: measure,
  });

  page.node.set(PDFName.of("VP"), ctx.obj([viewport]));
  return doc.save();
};

/* The georeferencing of the real "Mosbukta V5" sheet that surfaced MAP-19,
 * copied verbatim from the file. Its BBox is 1985.16 pt tall while the page is
 * only 1815 pt — the page is a crop of the bottom 91.47% of the map frame, so
 * treating the GPTS extent as the page's extent stretches the map ~9.33% too tall
 * and pushes it north. */
export const MOSBUKTA = {
  pageWidth: 2552,
  pageHeight: 1815,
  bbox: [0, 0, 2552, 1985.15625] as [number, number, number, number],
  gpts: [
    58.84587355320423, 8.778619569596296, 58.84587355320423, 8.899892132952433, 58.797041865778525,
    8.778619569596296, 58.797041865778525, 8.899892132952433,
  ],
  lpts: [
    0, 0.9995444784277998, 0.9996791153456915, 0.9995444784277998, 0, 0, 0.9996791153456915, 0,
  ],
} satisfies GeoPdfSpec;

/* The committed e2e fixture, tests/maps/synthetic-geopdf.pdf (written by
 * scripts/generate-geopdf-fixture.ts). Its BBox equals its page, so the map frame
 * IS the page — the shape that always rendered correctly, and must keep doing so.
 * It covers 68.0-68.2 N, 13.85-14.15 E so the specs' mocked GPS fix (68.1, 14.0)
 * lands on the sheet. Generated rather than exported from a real map, because a
 * real sheet's licence usually forbids publishing it in a public repository. */
export const TEST_SHEET = {
  pageWidth: 1701,
  pageHeight: 2268,
  bbox: [0, 0, 1701, 2268] as [number, number, number, number],
  gpts: [68.2, 13.85, 68.2, 14.15, 68.0, 13.85, 68.0, 14.15],
  lpts: [0, 1, 1, 1, 0, 0, 1, 0],
} satisfies GeoPdfSpec;
