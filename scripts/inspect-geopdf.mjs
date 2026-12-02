/* Dumps a GeoPDF's georeferencing so a misplaced overlay can be diagnosed from
 * the file itself rather than by eye.
 *
 *   node scripts/inspect-geopdf.mjs path/to/map.pdf
 *
 * The fields that matter (see MAP-19):
 *  - BBox vs page size: GPTS locates the BBox, NOT the page. When the BBox is
 *    larger than the page, the page is a CROP of the map frame; assuming
 *    otherwise stretches the overlay (a taller BBox pushes it north).
 *  - LPTS: where each GPTS pair sits as a fraction of the BBox. Spanning ~0..1
 *    means the map frame fills the BBox; anything less is a collar/inset.
 *  - GCS: the coordinate system. GPTS are lat/lon in this datum, so a non-WGS84
 *    datum would need converting (we assume WGS84 today).
 *
 * "georeferencing self-consistent" compares the map frame's aspect in PDF points
 * against its aspect in Web Mercator metres. A match means the FILE is fine and
 * any misplacement is ours. */

import { readFileSync } from "fs";
import {
  PDFDocument,
  PDFName,
  PDFArray,
  PDFDict,
  PDFNumber,
  PDFString,
  PDFHexString,
} from "pdf-lib";

const target = process.argv[2];
if (!target) {
  console.error("usage: node scripts/inspect-geopdf.mjs <file.pdf>");
  process.exit(1);
}

const R = 6378137;
const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 180 / 2));
const mercXm = (lon) => ((lon * Math.PI) / 180) * R;

const nums = (arr) => {
  const out = [];
  if (!(arr instanceof PDFArray)) return out;
  for (let i = 0; i < arr.size(); i++) {
    const v = arr.lookup(i);
    if (v instanceof PDFNumber) out.push(v.asNumber());
  }
  return out;
};

const str = (o) => {
  if (o instanceof PDFString || o instanceof PDFHexString) return o.decodeText();
  if (o instanceof PDFName) return o.asString().replace(/^\//, "");
  return null;
};

const doc = await PDFDocument.load(readFileSync(target), {
  updateMetadata: false,
  throwOnInvalidObject: false,
});
const page = doc.getPages()[0];
const { width: pageW, height: pageH } = page.getSize();

console.log(`File     : ${target}`);
console.log(`Pages    : ${doc.getPageCount()}`);
console.log(`MediaBox : ${JSON.stringify(page.getMediaBox())}`);
console.log(`CropBox  : ${JSON.stringify(page.getCropBox())}`);
console.log(`Rotation : ${page.getRotation().angle}`);

const vp = page.node.lookup(PDFName.of("VP"));
if (!(vp instanceof PDFArray)) {
  console.log("\nNo VP array — not an OGC GeoPDF (may still have a legacy LGIDict).");
  console.log(`LGIDict present? ${!!page.node.lookup(PDFName.of("LGIDict"))}`);
  process.exit(0);
}

for (let i = 0; i < vp.size(); i++) {
  const viewport = vp.lookup(i);
  if (!(viewport instanceof PDFDict)) continue;
  const measure = viewport.lookup(PDFName.of("Measure"));
  if (!(measure instanceof PDFDict)) continue;

  const bbox = nums(viewport.lookup(PDFName.of("BBox")));
  const gpts = nums(measure.lookup(PDFName.of("GPTS")));
  const lpts = nums(measure.lookup(PDFName.of("LPTS")));

  console.log(`\n--- VP[${i}] ${str(viewport.lookup(PDFName.of("Name"))) ?? ""} ---`);
  console.log(`  Subtype : ${str(measure.lookup(PDFName.of("Subtype")))}`);
  console.log(`  BBox    : [${bbox.join(", ")}]`);
  console.log(`  GPTS    : ${JSON.stringify(gpts)}`);
  console.log(`  LPTS    : ${JSON.stringify(lpts)}`);

  const gcs = measure.lookup(PDFName.of("GCS"));
  if (gcs instanceof PDFDict) {
    console.log(
      `  GCS     : ${str(gcs.lookup(PDFName.of("Type")))} EPSG=${gcs.lookup(PDFName.of("EPSG"))}`,
    );
    const wkt = str(gcs.lookup(PDFName.of("WKT")));
    if (wkt) console.log(`  WKT     : ${wkt.slice(0, 160)}...`);
  }

  if (bbox.length !== 4 || gpts.length < 8) continue;

  const bw = bbox[2] - bbox[0];
  const bh = bbox[3] - bbox[1];
  const us = lpts.length ? lpts.filter((_, k) => k % 2 === 0) : [0, 1];
  const vs = lpts.length ? lpts.filter((_, k) => k % 2 === 1) : [0, 1];
  const qW = (Math.max(...us) - Math.min(...us)) * bw;
  const qH = (Math.max(...vs) - Math.min(...vs)) * bh;

  const lats = gpts.filter((_, k) => k % 2 === 0);
  const lons = gpts.filter((_, k) => k % 2 === 1);
  const dX = mercXm(Math.max(...lons)) - mercXm(Math.min(...lons));
  const dY = (mercY(Math.max(...lats)) - mercY(Math.min(...lats))) * R;

  console.log(`\n  map frame        : ${qW.toFixed(2)} x ${qH.toFixed(2)} pt`);
  console.log(`  Mercator extent  : ${dX.toFixed(1)} x ${dY.toFixed(1)} m`);
  console.log(`  frame aspect     : ${(qW / qH).toFixed(6)}`);
  console.log(`  Mercator aspect  : ${(dX / dY).toFixed(6)}`);
  console.log(
    `  self-consistent? : ${Math.abs(qW / qH - dX / dY) < 1e-4 ? "YES — the file is correctly georeferenced" : "NO — the file itself is malformed"}`,
  );
  console.log(
    `  page vs frame    : page ${pageW} x ${pageH}; page covers ${((pageH / qH) * 100).toFixed(2)}% of the frame's height`,
  );
  if (Math.abs(qH / pageH - 1) > 1e-3) {
    console.log(
      `  >> page CROPS the frame: naively stretching it over the GPTS extent would be ${((qH / pageH - 1) * 100).toFixed(2)}% too tall (pushes the overlay north).`,
    );
  }
}
