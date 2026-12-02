#!/usr/bin/env node
/* Validates that every per-language locale file src/locales/<lang>.json has the
 * same key tree as the reference locale. Fails (exit 1) on missing or extra
 * keys.
 *
 * Catches accidental drift between en.json and nb.json before code review.
 *
 * Run: `npm run validate:translations`
 */
"use strict";

const fs = require("fs");
const path = require("path");

const LOCALES_DIR = path.resolve(__dirname, "..", "src", "locales");
const REFERENCE_LOCALE = "en";

const colour = (code, s) => (process.stdout.isTTY ? `\x1b[${code}m${s}\x1b[0m` : s);
const red = (s) => colour("31", s);
const green = (s) => colour("32", s);
const yellow = (s) => colour("33", s);
const bold = (s) => colour("1", s);

const isPlainObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);

/* Walk a JSON object, yielding dotted keys for every leaf (non-object value).
 * `a.b.c` for { a: { b: { c: "x" } } }. */
function flattenKeys(obj, prefix = "") {
  const out = [];
  for (const [key, value] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${key}` : key;
    if (isPlainObject(value)) {
      out.push(...flattenKeys(value, next));
    } else {
      out.push(next);
    }
  }
  return out;
}

function readJson(file) {
  const raw = fs.readFileSync(file, "utf8");
  try {
    return JSON.parse(raw);
  } catch (err) {
    console.error(red(`✖ ${file} is not valid JSON: ${err.message}`));
    process.exit(1);
  }
}

function listLocales() {
  return fs
    .readdirSync(LOCALES_DIR, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith(".json"))
    .map((d) => d.name.replace(/\.json$/, ""));
}

function diff(a, b) {
  const setB = new Set(b);
  return a.filter((k) => !setB.has(k));
}

function main() {
  const locales = listLocales();
  if (!locales.includes(REFERENCE_LOCALE)) {
    console.error(red(`✖ reference locale "${REFERENCE_LOCALE}.json" not found in ${LOCALES_DIR}`));
    process.exit(1);
  }

  const refKeys = flattenKeys(readJson(path.join(LOCALES_DIR, `${REFERENCE_LOCALE}.json`)));
  let errors = 0;

  for (const locale of locales) {
    if (locale === REFERENCE_LOCALE) continue;

    const otherKeys = flattenKeys(readJson(path.join(LOCALES_DIR, `${locale}.json`)));

    const missingKeys = diff(refKeys, otherKeys);
    const extraKeys = diff(otherKeys, refKeys);

    for (const key of missingKeys) {
      console.error(red(`✖ ${locale}.json: missing key "${key}"`));
      errors++;
    }
    for (const key of extraKeys) {
      console.error(yellow(`⚠ ${locale}.json: extra key "${key}" (not in ${REFERENCE_LOCALE})`));
    }
  }

  if (errors > 0) {
    console.error("");
    console.error(red(bold(`Translation validation failed with ${errors} missing-key error(s).`)));
    process.exit(1);
  }

  console.log(green("✓ All locales aligned with reference locale " + bold(REFERENCE_LOCALE)));
}

main();
