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

/* A real georeferenced GeoPDF (OGC GeoPDF, ~17 MB) committed under tests/maps/ —
 * the fixture for the upload and map specs. */
export const GEOPDF_FIXTURE = {
  path: path.join(currentDir, "..", "maps", "2026-01-09_(U)_GeoPDF_Vestfjorden_Water_Map.pdf"),
  /* The map name is the file name with the .pdf extension stripped; this
   * substring uniquely identifies the resulting card. */
  nameSubstring: "Vestfjorden",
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
