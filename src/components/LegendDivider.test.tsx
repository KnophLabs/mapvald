import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { LegendDivider } from "./LegendDivider";

describe("LegendDivider", () => {
  it("is hidden from assistive tech", () => {
    /* Purely decorative — announcing it would put a meaningless node between the
       tray's links and its imprint. */
    render(<LegendDivider id="LegendDivider" />);
    expect(screen.getByTestId("legend-divider")).toHaveAttribute("aria-hidden", "true");
  });

  it("draws two hairlines around a gold diamond", () => {
    render(<LegendDivider id="LegendDivider" />);
    expect(screen.getByTestId("legend-divider").children).toHaveLength(3);
    const diamond = screen.getByTestId("legend-divider-diamond");
    expect(diamond.className).toContain("bg-accent");
    expect(diamond.className).toContain("rotate-45");
  });

  it("punches the page colour around the diamond", () => {
    /* The ring is what makes the hairline appear to pass behind the diamond
       rather than through it. Without it the rule cuts the shape in half. */
    render(<LegendDivider id="LegendDivider" />);
    expect(screen.getByTestId("legend-divider-diamond").className).toContain(
      "shadow-[0_0_0_3px_var(--color-background)]",
    );
  });

  it("takes its id from the caller, so two dividers cannot collide", () => {
    /* The tray and the site footer each render one. They do not share a page
       today, but nothing enforces that, and a hardcoded id would duplicate the
       moment they did.
       Deliberately an id no caller uses: asserting "FooterLegendDivider" would
       still pass if the component hardcoded that exact string, which is the
       failure this test exists to catch. */
    render(<LegendDivider id="ArbitraryDividerId" />);
    expect(screen.getByTestId("legend-divider")).toHaveAttribute("id", "ArbitraryDividerId");
  });

  it("accepts spacing from the caller", () => {
    render(<LegendDivider id="LegendDivider" className="my-4" />);
    expect(screen.getByTestId("legend-divider")).toHaveClass("my-4");
  });
});
