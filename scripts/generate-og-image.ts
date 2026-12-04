/**
 * Generates the social-share (Open Graph / Twitter) card at
 * `public/og-image.png` — 1200×630, the size every platform expects.
 *
 *   npm run generate:og
 *
 * It renders an HTML card with the Playwright chromium that is already a dev
 * dependency, so the asset is reproducible from source rather than hand-made in
 * a design tool. The screenshot inside the phone frame is a REAL capture of the
 * map viewer produced by `scripts/capture-app-shot.ts`, so the promo cannot
 * drift from what the app actually looks like.
 *
 * Re-run after changing the copy, the brand colours, or the screenshot. The
 * generated PNG is committed so deploys never need a browser.
 */
import { existsSync, readFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { chromium } from "@playwright/test";

const currentDir = dirname(fileURLToPath(import.meta.url));
const root = resolve(currentDir, "..");

const OUTPUT = resolve(root, "public/og-image.png");
const SHOT = resolve(root, "public/social/app-map.png");
const LOGO = resolve(root, "src/assets/mapvald-logo.svg");

/* Brand palette, lifted from the app's own theme so the card matches the
 * product rather than approximating it. */
const INK = "#0f1c14";

const SAND = "#f1efe2";
const GOLD = "#d4a148";

const toDataUri = (path: string, mime: string): string => {
  if (!existsSync(path)) {
    throw new Error(
      `Missing ${path}. Run \`npm run generate:shot\` first (it needs the dev server running).`,
    );
  }
  return `data:${mime};base64,${readFileSync(path).toString("base64")}`;
};

const shot = toDataUri(SHOT, "image/png");
const logo = toDataUri(LOGO, "image/svg+xml");

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" />
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; font-family: 'Inter', system-ui, sans-serif; }
  body { width: 1200px; height: 630px; overflow: hidden; }
  .card {
    position: relative; width: 1200px; height: 630px; overflow: hidden;
    display: flex; align-items: center; gap: 48px; padding: 64px 70px;
    color: ${SAND};
    background:
      radial-gradient(820px 520px at 90% -10%, rgba(34,83,53,0.55), transparent 62%),
      radial-gradient(680px 480px at -6% 112%, rgba(212,161,72,0.18), transparent 60%),
      linear-gradient(140deg, #10221a, ${INK});
  }
  /* Faint contour lines — a map app's card should feel like a map. */
  .contours { position: absolute; inset: 0; opacity: 0.16; }
  .left { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; }
  .brand { display: flex; align-items: center; gap: 16px; margin-bottom: 28px; }
  .logo {
    width: 66px; height: 66px; border-radius: 18px; background: ${SAND};
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 10px 34px rgba(0,0,0,0.42);
  }
  .logo img { width: 46px; height: 46px; }
  .wordmark { font-size: 42px; font-weight: 800; letter-spacing: -0.025em; color: ${SAND}; }
  h1 { font-size: 54px; line-height: 1.08; font-weight: 800; letter-spacing: -0.03em; }
  .grad { color: ${GOLD}; }
  .sub { margin-top: 18px; font-size: 23px; line-height: 1.5; color: #b6c6b8; max-width: 520px; }
  .pills { display: flex; flex-wrap: wrap; gap: 11px; margin-top: 28px; }
  .pill {
    display: inline-flex; align-items: center; gap: 9px;
    padding: 11px 17px; border-radius: 999px; font-size: 19px; font-weight: 600;
    background: rgba(241,239,226,0.07); border: 1px solid rgba(241,239,226,0.16); color: #dce7dd;
  }
  .pill svg { width: 19px; height: 19px; stroke: ${GOLD}; fill: none; stroke-width: 2.2; }
  .url { margin-top: 30px; font-size: 20px; font-weight: 600; color: #7f9484; letter-spacing: 0.02em; }
  .right { flex: 0 0 336px; display: flex; align-items: center; justify-content: center; }
  .phone {
    width: 264px; height: 536px; border-radius: 42px; padding: 9px;
    background: linear-gradient(to bottom, #46503f, #171d18);
    box-shadow: 0 30px 70px rgba(0,0,0,0.5); transform: rotate(2.5deg);
  }
  .screen { width: 100%; height: 100%; border-radius: 34px; overflow: hidden; background: ${SAND}; }
  .screen img { width: 100%; height: 100%; object-fit: cover; object-position: top center; }
</style>
</head>
<body>
  <div class="card">
    <svg class="contours" viewBox="0 0 1200 630" preserveAspectRatio="none">
      ${[0, 1, 2, 3, 4, 5, 6]
        .map(
          (i) =>
            `<path d="M-40 ${90 + i * 82} C 220 ${30 + i * 82}, 420 ${170 + i * 82}, 700 ${100 + i * 82} S 1120 ${40 + i * 82}, 1240 ${120 + i * 82}" fill="none" stroke="${GOLD}" stroke-width="1.6" />`,
        )
        .join("")}
    </svg>

    <div class="left">
      <div class="brand">
        <div class="logo"><img src="${logo}" alt="" /></div>
        <div class="wordmark">Mapvald</div>
      </div>

      <h1>Your maps,<br />where you need them.<br /><span class="grad">Even off-grid.</span></h1>

      <div class="sub">
        Overlay a georeferenced PDF on a live map and see your GPS position on it —
        stored on your device, so it works with no signal.
      </div>

      <div class="pills">
        <div class="pill">
          <svg viewBox="0 0 24 24"><path d="M21 10c0 7-9 12-9 12s-9-5-9-12a9 9 0 0 1 18 0Z"/><circle cx="12" cy="10" r="3"/></svg>
          Live GPS
        </div>
        <div class="pill">
          <svg viewBox="0 0 24 24"><path d="M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3Z"/><path d="M9 4v13M15 7v13"/></svg>
          GeoPDF &amp; GPX
        </div>
        <div class="pill">
          <svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>
          Works offline
        </div>
      </div>

      <div class="url">mapvald.app</div>
    </div>

    <div class="right">
      <div class="phone"><div class="screen"><img src="${shot}" alt="" /></div></div>
    </div>
  </div>
</body>
</html>`;

const main = async (): Promise<void> => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  try {
    await page.setContent(html, { waitUntil: "networkidle" });

    /* document.fonts.ready resolves when loading FINISHES — including when it
     * failed — so on its own it would happily let us photograph the card in the
     * fallback face and commit that.
     *
     * Assert on DECLARED faces, not document.fonts.check(). check() answers "can
     * this be rendered", which is true whenever the machine happens to have Inter
     * installed locally — so it passes on a designer's laptop and fails on a
     * clean CI box, regardless of whether the webfont actually arrived. The
     * FontFaceSet only contains faces declared by CSS, so a loaded entry there
     * proves the stylesheet resolved and a font file was fetched.
     *
     * Only one face reports "loaded": Google Fonts splits each weight across
     * unicode-range subsets and the browser fetches just the subsets it needs. */
    await page.evaluate(() => document.fonts.ready);
    const fonts = await page.evaluate(() => ({
      declared: [...document.fonts].filter((face) => face.family.includes("Inter")).length,
      loaded: [...document.fonts].filter(
        (face) => face.family.includes("Inter") && face.status === "loaded",
      ).length,
    }));
    if (fonts.declared === 0 || fonts.loaded === 0) {
      throw new Error(
        `Inter webfont did not load (declared: ${fonts.declared}, loaded: ${fonts.loaded}). ` +
          `The card would render in the fallback face. Check network access to ` +
          `fonts.googleapis.com and re-run.`,
      );
    }

    await page.screenshot({ path: OUTPUT });
    console.log(`Generated ${OUTPUT}`);
  } finally {
    await browser.close();
  }
};

await main();
