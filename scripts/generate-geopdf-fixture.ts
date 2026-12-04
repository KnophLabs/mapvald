/**
 * Writes the georeferenced e2e fixture, tests/maps/synthetic-geopdf.pdf.
 *
 *   npm run generate:fixture
 *
 * The upload, map, GPS and overlay specs (and `npm run generate:shot`) need a
 * real file on disk that goes through the whole browser pipeline. A GeoPDF
 * exported from a real map is usually licensed in a way that forbids publishing
 * it in a public repository, so the fixture is generated from the same pdf-lib
 * helper the integration tests use — a few KB, MIT like the rest of the repo.
 * The output is committed; re-run this only after changing `TEST_SHEET`.
 */
import { writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { buildGeoPdf, TEST_SHEET } from "../tests/helpers/geopdf-fixture";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = resolve(root, "tests/maps/synthetic-geopdf.pdf");

const main = async (): Promise<void> => {
  writeFileSync(OUTPUT, await buildGeoPdf(TEST_SHEET));
  process.stdout.write(`Wrote ${OUTPUT}\n`);
};

await main();
