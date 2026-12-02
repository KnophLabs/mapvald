import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { MapOpacityPanel } from "./MapOpacityPanel";

describe("MapOpacityPanel", () => {
  it("shows the opacity as a whole percentage", () => {
    /* The slider works in 0..1; the readout is what the user reads. */
    render(<MapOpacityPanel opacity={0.75} onOpacityChange={vi.fn()} />);
    expect(screen.getByTestId("opacity-value")).toHaveTextContent("75%");
  });

  it("rounds rather than showing a fraction of a percent", () => {
    render(<MapOpacityPanel opacity={0.427} onOpacityChange={vi.fn()} />);
    expect(screen.getByTestId("opacity-value")).toHaveTextContent("43%");
  });

  it("sits bottom-left, in the column with the info stack", () => {
    /* The design puts the floating panels in one column down the left edge
       rather than centring them. */
    const { container } = render(<MapOpacityPanel opacity={0.5} onOpacityChange={vi.fn()} />);
    const panel = container.firstElementChild;
    expect(panel?.className).toContain("left-3");
    expect(panel?.className).not.toContain("left-1/2");
  });

  it("lifts clear of the cookie banner", () => {
    /* --consent-inset is the banner's live height; without the term the banner
       covers this panel on a visitor's first look at the map. */
    const { container } = render(<MapOpacityPanel opacity={0.5} onOpacityChange={vi.fn()} />);
    expect(container.firstElementChild?.className).toContain("var(--consent-inset,0px)");
  });

  it("stops short of the tool rail", () => {
    /* The width reserves the rail's 52px plus a gap, so a wide panel cannot
       slide underneath it. */
    const { container } = render(<MapOpacityPanel opacity={0.5} onOpacityChange={vi.fn()} />);
    expect(container.firstElementChild?.className).toContain("calc(100%-5.25rem)");
  });
});
