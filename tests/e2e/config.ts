/* E2E configuration constants: a single place to read the dev-server port and
 * the map fixtures, so spec files import named constants instead of hard-coding
 * URLs and paths.
 *
 * 7090 is the mapvald-custom app port — every port this project uses is
 * shifted off the standard ranges to avoid collisions with sibling projects.
 * Override with MAPVALD_PORT. */

import path from "path";
import { fileURLToPath } from "url";

export const APP_PORT = Number(process.env.MAPVALD_PORT ?? 7090);
export const BASE_URL = `http://localhost:${APP_PORT}`;

const currentDir = path.dirname(fileURLToPath(import.meta.url));

/* A small synthetic georeferenced GeoPDF (OGC GeoPDF structure, a few KB),
 * written by scripts/generate-geopdf-fixture.ts and committed under tests/maps/ —
 * the fixture for the upload and map specs. It covers the mocked GPS fix the GPS
 * and recording specs use (68.1 N, 14.0 E). */
export const GEOPDF_FIXTURE = {
  path: path.join(currentDir, "..", "maps", "synthetic-geopdf.pdf"),
  /* The map name is the file name with the .pdf extension stripped; this
   * substring uniquely identifies the resulting card. */
  nameSubstring: "synthetic-geopdf",
};

/* A second, non-georeferenced PDF (opens the manual-align dialog on upload). */
export const PLAIN_PDF_FIXTURE = {
  path: path.join(currentDir, "..", "maps", "plain.pdf"),
  nameSubstring: "plain",
};

/* A malformed .pdf (valid extension, invalid body) — passes the type/size gate
 * but fails to render, so it exercises graceful upload error handling. */
export const CORRUPT_PDF_FIXTURE = {
  path: path.join(currentDir, "..", "maps", "corrupt.pdf"),
};

/* A real exported hiking track (GPX). The map name is the file name without the
 * .gpx extension; "blokkhus" uniquely identifies the resulting card. */
export const GPX_FIXTURE = {
  path: path.join(currentDir, "..", "maps", "fra-l-nset-til-dindalshytta-via-blokkhus-route.gpx"),
  nameSubstring: "blokkhus",
};
