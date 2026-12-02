import { describe, it, expect } from "vitest";

import { parseAcceptLanguage, matchAcceptLanguage, primarySubtag } from "./acceptLanguage";

const tags = (header: string | null | undefined): string[] =>
  parseAcceptLanguage(header).map((range) => range.tag);

describe("primarySubtag", () => {
  it("takes everything before the first hyphen", () => {
    expect(primarySubtag("nb-no")).toBe("nb");
    expect(primarySubtag("zh-hant-tw")).toBe("zh");
    expect(primarySubtag("en")).toBe("en");
  });

  it("does not truncate a longer word to a shorter one", () => {
    /* The bug this exists to prevent: `startsWith("no")` also matched "nope". */
    expect(primarySubtag("nope")).toBe("nope");
    expect(primarySubtag("norwegian-ish")).toBe("norwegian");
  });
});

describe("parseAcceptLanguage", () => {
  it("returns nothing for an absent or empty header", () => {
    expect(parseAcceptLanguage(null)).toEqual([]);
    expect(parseAcceptLanguage(undefined)).toEqual([]);
    expect(parseAcceptLanguage("")).toEqual([]);
    expect(parseAcceptLanguage("   ")).toEqual([]);
  });

  it("keeps a browser's own order when every weight is equal", () => {
    /* What Chrome and Safari send: most preferred first, no weights at all. */
    expect(tags("da, en-gb, en")).toEqual(["da", "en-gb", "en"]);
  });

  it("defaults a missing weight to 1", () => {
    expect(parseAcceptLanguage("nb")).toEqual([{ tag: "nb", quality: 1 }]);
  });

  it("sorts by weight, not by written order", () => {
    /* The whole point: a header that has been through a proxy, or ordered by
       hand, can disagree with its own sequence. */
    expect(tags("en;q=0.3,nb;q=0.9")).toEqual(["nb", "en"]);
  });

  it("keeps written order for equal weights", () => {
    /* Array.prototype.sort is stable, and the written order is itself a
       statement of preference. */
    expect(tags("nb;q=0.8,en;q=0.8")).toEqual(["nb", "en"]);
    expect(tags("en;q=0.8,nb;q=0.8")).toEqual(["en", "nb"]);
  });

  it("drops entries the client marked as not acceptable", () => {
    /* q=0 has a specific meaning in the RFC and is not merely a low score. */
    expect(tags("nb;q=0,en;q=0.5")).toEqual(["en"]);
  });

  it.each([
    ["partially numeric", "nb;q=0.8junk"],
    ["above the range", "nb;q=1.5"],
    ["below the range", "nb;q=-1"],
    ["not a number", "nb;q=banana"],
    ["empty", "nb;q="],
    ["whitespace", "nb;q= "],
  ])("treats a %s weight as malformed and defaults it to 1", (_label, header) => {
    /* Malformed weight means ignore the weight, not ignore the language — each
       of these dropped or mis-ranked a language the client did ask for. */
    expect(parseAcceptLanguage(header)).toEqual([{ tag: "nb", quality: 1 }]);
  });

  it("ignores parameters other than q", () => {
    expect(parseAcceptLanguage("nb;foo=bar;q=0.5")).toEqual([{ tag: "nb", quality: 0.5 }]);
  });

  it("lower-cases and trims", () => {
    expect(tags("  NB-NO ;  q=0.9 , EN ")).toEqual(["en", "nb-no"]);
  });

  it("keeps the first mention of a repeated tag", () => {
    /* A duplicate is malformed; first-preference is the reading applied
       everywhere else here. */
    expect(parseAcceptLanguage("nb;q=0.9,nb;q=0.1")).toEqual([{ tag: "nb", quality: 0.9 }]);
  });

  it("does not let a later mention resurrect a tag the first one refused", () => {
    /* The client says Norwegian is not acceptable, then contradicts itself.
       Deduplicating against the accepted ranges would drop the q=0 before the
       tag was ever recorded, so the second mention sailed through and handed
       them the language they had just refused. */
    expect(tags("nb;q=0,nb;q=1,en")).toEqual(["en"]);
  });

  it("keeps the wildcard as a range rather than discarding it", () => {
    expect(tags("de;q=0.9,*;q=0.5")).toEqual(["de", "*"]);
  });

  it("skips empty entries from a trailing or doubled comma", () => {
    expect(tags("nb,,en,")).toEqual(["nb", "en"]);
  });
});

describe("matchAcceptLanguage", () => {
  /* A stand-in app: two languages, one alias. */
  const resolve = (tag: string, primary: string): string | undefined =>
    ({ nb: "NB", nn: "NB", en: "EN" })[tag] ?? { nb: "NB", nn: "NB", en: "EN" }[primary];

  it("returns the first range it can serve", () => {
    expect(matchAcceptLanguage("nb-no,en", resolve, "EN")).toBe("NB");
  });

  it("skips what it cannot serve rather than giving up", () => {
    /* German is not on offer; of what is, Norwegian is the more wanted. */
    expect(matchAcceptLanguage("de;q=0.9,nb;q=0.8,en;q=0.1", resolve, "EN")).toBe("NB");
  });

  it("resolves an alias onto the shipped language", () => {
    expect(matchAcceptLanguage("nn-no", resolve, "EN")).toBe("NB");
  });

  it("answers the wildcard with the caller's own preference", () => {
    /* `*` means "anything else is fine", so it is a match rather than a skip. */
    expect(matchAcceptLanguage("de;q=0.9,*;q=0.5", resolve, "EN")).toBe("EN");
  });

  it("does not let a wildcard outrank a language it can actually serve", () => {
    expect(matchAcceptLanguage("*;q=0.5,nb;q=0.9", resolve, "EN")).toBe("NB");
  });

  it("returns undefined when nothing matches, leaving the fallback to the caller", () => {
    expect(matchAcceptLanguage("de,fr,ja", resolve, "EN")).toBeUndefined();
    expect(matchAcceptLanguage("", resolve, "EN")).toBeUndefined();
  });
});
