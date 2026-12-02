/* Regenerates the PWA / favicon assets in /public from the source logo SVG.
 *
 * Run with: node scripts/generate-icons.mjs
 *
 * The logo is a rounded square on a cream (#F1EFE2) background. The corners
 * outside that rounded square are kept transparent so the rounded edge stays
 * visible. The PWA splash (manifest background_color) is cream too, so the
 * transparent corners blend in there. Apple touch icons are the exception:
 * iOS composites transparency onto black and applies its own rounding, so that
 * one is flattened onto cream. */
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const svgPath = join(root, "src", "assets", "mapvald-logo.svg");
const publicDir = join(root, "public");

/* Cream background that fills the logo's rounded square. */
const BG = { r: 241, g: 239, b: 226, alpha: 1 };

const svg = await readFile(svgPath);

/* Render the SVG to a PNG buffer at the requested size. With flat=true the
 * image is composited onto cream (corners filled); otherwise the corners
 * outside the logo's rounded square stay transparent. */
async function renderPng(size, flat = false) {
  const transparent = { r: 0, g: 0, b: 0, alpha: 0 };
  let pipeline = sharp(svg, { density: 384 }).resize(size, size, {
    fit: "contain",
    background: transparent,
  });
  if (flat) pipeline = pipeline.flatten({ background: BG });
  return pipeline.png().toBuffer();
}

/* Wrap one or more PNG buffers into a single .ico container. Windows / browsers
 * accept PNG-encoded ICO entries, so no BMP encoding is needed. */
function buildIco(pngs) {
  const count = pngs.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(count, 4);

  const entries = [];
  let offset = 6 + count * 16;
  for (const { size, data } of pngs) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // width (0 = 256)
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // height
    entry.writeUInt8(0, 2); // palette
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(data.length, 8); // image size
    entry.writeUInt32LE(offset, 12); // image offset
    offset += data.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

/* PWA + Apple icons. [name, size, flatten?] */
const targets = [
  ["icon-192.png", 192, false],
  ["icon-512.png", 512, false],
  ["apple-touch-icon.png", 180, true],
];
for (const [name, size, flat] of targets) {
  await writeFile(join(publicDir, name), await renderPng(size, flat));
  console.log(`wrote ${name} (${size}x${size})${flat ? " [flat]" : ""}`);
}

/* Multi-resolution favicon.ico — transparent corners. */
const icoSizes = [16, 32, 48];
const icoPngs = await Promise.all(
  icoSizes.map(async (size) => ({ size, data: await renderPng(size) })),
);
await writeFile(join(publicDir, "favicon.ico"), buildIco(icoPngs));
console.log(`wrote favicon.ico (${icoSizes.join(", ")})`);
