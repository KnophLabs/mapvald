import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { Wordmark } from "./Wordmark";

vi.mock("@/assets/mapvald-logo.svg", () => ({ default: "logo.svg" }));

describe("Wordmark", () => {
  it("names the product once, not twice", () => {
    const { container } = render(<Wordmark />);
    /* The mark's alt is empty on purpose: the word beside it is the accessible
       name, so describing the image too makes a screen reader say "Mapvald"
       twice in a row. */
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
    expect(screen.getByText("Mapvald")).toBeInTheDocument();
  });

  it("renders the mark alone when the name is suppressed", () => {
    render(<Wordmark showName={false} />);
    expect(screen.queryByText("Mapvald")).not.toBeInTheDocument();
  });

  it("sizes the mark to the value asked for", () => {
    const { container } = render(<Wordmark size={36} />);
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("width", "36");
    expect(img).toHaveAttribute("height", "36");
  });

  it("is block-level, so it cannot sit on a parent's text baseline", () => {
    /* Pinning a class, which is normally a smell — but jsdom does no layout, so
       the bug is invisible to a component test and only the unit that differs
       can be asserted here. tests/e2e/04-shell/04-04-header-alignment.spec.ts
       checks the real geometry.

       The bug: as `inline-flex` the lockup aligned on the parent's baseline, so
       the parent's line-height reserved descender space below it *inside* the
       wrapper. A 28px lockup sat in a 34px anchor and `items-center` then
       centred the anchor, leaving the logo 3.5px above the header's middle. */
    const { container } = render(<Wordmark />);
    const root = container.firstElementChild;
    expect(root?.className).toContain("flex");
    expect(root?.className).not.toContain("inline-flex");
    /* w-fit keeps it shrink-to-fit, so the centred footer lockup still centres
       instead of stretching across its column. */
    expect(root?.className).toContain("w-fit");
  });

  it("scales the word with the mark", () => {
    /* The three sizes exist because the lockup appears in bars of different
       heights; the word has to keep pace or the mark starts to dominate. */
    const { container: small } = render(<Wordmark size={28} />);
    expect(small.querySelector("span > span")).toHaveClass("text-lg");

    const { container: large } = render(<Wordmark size={36} />);
    expect(large.querySelector("span > span")).toHaveClass("text-2xl");
  });
});
