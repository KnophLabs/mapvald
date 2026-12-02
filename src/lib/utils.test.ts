import { describe, it, expect } from "vitest";
import { cn } from "./utils";

/* Smoke test for the only utility currently in src/lib/utils.ts. Real
 * component tests live next to their components as `*.test.tsx`. This file
 * exists so `npm run test:component` has at least one real assertion until
 * the test suite grows. */

describe("cn", () => {
  it("merges class names", () => {
    expect(cn("px-2", "py-2")).toBe("px-2 py-2");
  });

  it("deduplicates conflicting tailwind classes (right wins)", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  it("ignores falsy values", () => {
    const isHidden = false as boolean;
    expect(cn("text-base", isHidden && "hidden", null, undefined, "")).toBe("text-base");
  });
});
