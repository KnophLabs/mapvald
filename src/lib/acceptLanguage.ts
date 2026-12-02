/* Accept-Language parsing, per RFC 9110 §12.5.4.
 *
 * Deliberately knows nothing about which languages Mapvald ships. It turns a
 * header into an ordered list of what the client asked for; deciding which of
 * those we can serve is `src/lib/i18n.ts`'s job, because that is where the
 * aliases live (Nynorsk and generic Norwegian both resolve to Bokmål).
 *
 * Split out because the previous inline version accumulated three separate
 * defects in about thirty lines — prefix matching that let "nope" resolve to
 * Norwegian, `parseFloat` half-reading "0.8junk" as 0.8, and `Number("")`
 * reading a bare "q=" as zero and dropping the language. Every one was a
 * parsing bug wearing a language-selection costume. Separating the two makes
 * each testable on its own, and means adding a language later touches a table
 * rather than this logic.
 *
 * Not a dependency: `negotiator` needs a Node `IncomingMessage` so it cannot
 * serve the client half of an isomorphic call, and the rest are more bytes than
 * this file for a bundle that has to work offline. */

/* A single entry from the header: a language range and how much the client
 * wants it. */
export interface LanguageRange {
  /* Lower-cased, whitespace-trimmed. `*` is the wildcard range, meaning "any
   * language not already named". */
  tag: string;
  /* 0 < quality <= 1. Entries at q=0 are dropped during parsing — the RFC
   * defines them as "not acceptable" — so a range that survives is always one
   * the client will accept. */
  quality: number;
}

/* The primary subtag: everything before the first hyphen.
 *
 * Matched whole rather than by prefix. `startsWith("no")` also matches "nope"
 * and "norwegian-ish", which is how a header asking for English ended up
 * rendering Norwegian. */
export const primarySubtag = (tag: string): string => tag.split("-")[0] ?? "";

/* A quality value is a number from 0 to 1. Anything else is malformed and takes
 * the default of 1 rather than being partially read or treated as zero:
 *
 *   "0.8junk"  Number.parseFloat returns 0.8 — a value the client never sent
 *   "1.5"      out of range, and would outrank every well-formed entry
 *   ""  / " "  Number returns 0, which reads as "not acceptable" and silently
 *              drops a language the client did ask for
 *
 * Defaulting is the lenient choice, and the right one here: a malformed weight
 * is a reason to ignore the weight, not to ignore the language. */
const parseQuality = (raw: string | undefined): number => {
  if (raw === undefined) return 1;
  const trimmed = raw.trim();
  if (trimmed === "") return 1;
  const value = Number(trimmed);
  return Number.isFinite(value) && value >= 0 && value <= 1 ? value : 1;
};

/* Parse an Accept-Language header into ranges, most-preferred first.
 *
 * Sorted by quality descending. `Array.prototype.sort` is stable, so entries of
 * equal quality keep the order the client wrote them in — which is itself a
 * statement of preference and the only signal available at that point. */
export const parseAcceptLanguage = (header: string | null | undefined): LanguageRange[] => {
  if (header === null || header === undefined) return [];

  const ranges: LanguageRange[] = [];
  /* Tracked separately from `ranges`, and marked *before* the q=0 filter.
   *
   * A repeated tag is malformed and the first mention wins. Deduplicating
   * against the accepted ranges instead would let a later mention resurrect a
   * tag the first mention had excluded: in `nb;q=0,nb;q=1,en` the client says
   * Norwegian is not acceptable and then contradicts itself, and reading the
   * second mention gives them the language they first refused. */
  const seen = new Set<string>();

  for (const entry of header.toLowerCase().split(",")) {
    const [rawTag, ...params] = entry.split(";");
    const tag = (rawTag ?? "").trim();
    if (tag === "") continue;
    if (seen.has(tag)) continue;
    seen.add(tag);

    /* Any parameter may appear; only `q` carries meaning here. */
    const qParam = params.find((param) => param.trim().startsWith("q="));
    const quality = parseQuality(qParam?.trim().slice(2));

    /* q=0 is "not acceptable" — the client is explicitly excluding it. */
    if (quality <= 0) continue;

    ranges.push({ tag, quality });
  }

  return ranges.sort((a, b) => b.quality - a.quality);
};

/* Walk the header's ranges in preference order and return the first thing
 * `resolve` recognises.
 *
 * `resolve` is given both the full tag and its primary subtag, so a caller can
 * match exactly (`nb-no`), by language (`nb`), or alias several onto one
 * (`nn` and `no` both meaning Bokmål) without this module knowing any of it.
 *
 * The wildcard `*` means "anything else is fine", so it resolves to
 * `wildcard` — the caller's own first preference — rather than being skipped.
 * A header of `de;q=0.9,*;q=0.5` is asking for German, then whatever we like. */
export const matchAcceptLanguage = <T>(
  header: string | null | undefined,
  resolve: (tag: string, primary: string) => T | undefined,
  wildcard: T,
): T | undefined => {
  for (const range of parseAcceptLanguage(header)) {
    if (range.tag === "*") return wildcard;
    const matched = resolve(range.tag, primarySubtag(range.tag));
    if (matched !== undefined) return matched;
  }
  return undefined;
};
