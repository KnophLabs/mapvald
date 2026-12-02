import { describe, it, expect, vi } from "vitest";

/* i18n.ts calls resolveLocale() at module scope to build the client instance,
 * and the server half of that reads a request cookie — which throws outside the
 * server runtime. detectLocale itself is pure; stubbing the request accessors is
 * what makes it reachable from a unit test at all. */
vi.mock("@tanstack/react-start/server", () => ({
  getCookie: () => undefined,
  getRequestHeader: () => undefined,
}));

import { detectLocale, SupportedLocale } from "./i18n";

describe("detectLocale", () => {
  it("maps every Norwegian variant to Bokmål", () => {
    /* The product ships one Norwegian; a Nynorsk or generic-"no" speaker is
       far better served by it than by English. */
    for (const tag of ["nb", "nb-NO", "nn", "nn-NO", "no", "no-NO"]) {
      expect(detectLocale(tag)).toBe(SupportedLocale.Nb);
    }
  });

  it("maps English to English", () => {
    for (const tag of ["en", "en-US", "en-GB"]) {
      expect(detectLocale(tag)).toBe(SupportedLocale.En);
    }
  });

  it("falls back to English for anything unshipped", () => {
    for (const tag of ["de-DE", "fr", "ja", "", null, undefined]) {
      expect(detectLocale(tag)).toBe(SupportedLocale.En);
    }
  });

  it("answers a wildcard with English rather than treating it as unknown", () => {
    /* Same result as the fallback, different reason: `*` means "anything is
       fine", so it is a match on our own first preference. Asserted separately
       because a wildcard must not outrank a language we can actually serve. */
    expect(detectLocale("*")).toBe(SupportedLocale.En);
    expect(detectLocale("de;q=0.9,*;q=0.5")).toBe(SupportedLocale.En);
    expect(detectLocale("*;q=0.5,nb;q=0.9")).toBe(SupportedLocale.Nb);
  });

  it("takes the first entry when a browser orders by preference", () => {
    /* What Chrome and Safari actually send. */
    expect(detectLocale("nb-NO,nb;q=0.9,en;q=0.8")).toBe(SupportedLocale.Nb);
    expect(detectLocale("en-GB,en;q=0.9,nb;q=0.8")).toBe(SupportedLocale.En);
  });

  it("honours quality values over written order", () => {
    /* The bug this replaced: reading position alone served a header that asks
       plainly for Norwegian an English page. Happens when a header has been
       through a proxy or ordered by hand. */
    expect(detectLocale("en;q=0.3,nb;q=0.9")).toBe(SupportedLocale.Nb);
    expect(detectLocale("nb;q=0.2,en;q=0.7")).toBe(SupportedLocale.En);
  });

  it("skips languages it cannot serve rather than giving up at the first one", () => {
    /* German is not on offer; of what is, Norwegian is the more wanted. */
    expect(detectLocale("de;q=0.9,nb;q=0.8,en;q=0.1")).toBe(SupportedLocale.Nb);
  });

  it("treats q=0 as 'not acceptable'", () => {
    expect(detectLocale("nb;q=0,en;q=0.5")).toBe(SupportedLocale.En);
  });

  it("keeps written order on a tie, which is the browser's own preference", () => {
    expect(detectLocale("nb;q=0.8,en;q=0.8")).toBe(SupportedLocale.Nb);
    expect(detectLocale("en;q=0.8,nb;q=0.8")).toBe(SupportedLocale.En);
  });

  it("treats a malformed q as the default rather than discarding the language", () => {
    expect(detectLocale("nb;q=banana")).toBe(SupportedLocale.Nb);
  });

  it("treats a bare q= as malformed rather than as zero", () => {
    /* Number("") is 0, which would read "q=" as "not acceptable" and drop the
       language entirely. It is a malformed value, so it takes the default. */
    expect(detectLocale("nb;q=,en;q=0.5")).toBe(SupportedLocale.Nb);
    expect(detectLocale("nb;q= ,en;q=0.5")).toBe(SupportedLocale.Nb);
  });

  it("matches the whole primary subtag, not a prefix of it", () => {
    /* `startsWith` accepted anything beginning with those letters, so "nope"
       resolved to Norwegian and shadowed the English entry after it. */
    expect(detectLocale("nope;q=0.9,en;q=0.1")).toBe(SupportedLocale.En);
    expect(detectLocale("norwegian-ish,en")).toBe(SupportedLocale.En);
    expect(detectLocale("english-ish,nb")).toBe(SupportedLocale.Nb);
  });

  it("still matches a region-qualified subtag", () => {
    /* The boundary is "-" or end of tag, so nb-NO must keep working. */
    expect(detectLocale("nb-NO")).toBe(SupportedLocale.Nb);
    expect(detectLocale("en-GB")).toBe(SupportedLocale.En);
  });

  it("rejects a partially numeric quality rather than half-reading it", () => {
    /* Number.parseFloat("0.8junk") returns 0.8. Malformed takes the default of
       1, so nb outranks en here rather than losing to it. */
    expect(detectLocale("nb;q=0.8junk,en;q=0.9")).toBe(SupportedLocale.Nb);
  });

  it("stops an out-of-range quality outranking a well-formed one", () => {
    /* q=1.5 used to be read literally and beat everything. It is malformed, so
       it now takes the default of 1 — which means it can tie but never win, and
       the written order decides. Reversing the pair proves it is the order
       deciding rather than the 1.5. */
    expect(detectLocale("en;q=1,nb;q=1.5")).toBe(SupportedLocale.En);
    expect(detectLocale("nb;q=1.5,en;q=1")).toBe(SupportedLocale.Nb);
  });

  it("tolerates whitespace and casing", () => {
    expect(detectLocale("  NB-no ;  q=0.9 , EN ; q=0.4 ")).toBe(SupportedLocale.Nb);
  });
});
