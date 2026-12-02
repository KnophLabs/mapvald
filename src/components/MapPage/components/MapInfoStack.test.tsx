import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { MapInfoStack } from "./MapInfoStack";

const mapState = (id: string, name: string) =>
  ({ map: { id, name }, imageObjectUrl: null }) as never;

describe("MapInfoStack", () => {
  it("names the map you are looking at", () => {
    render(
      <MapInfoStack
        active={mapState("m1", "Kartverket-Bergen")}
        extraOverlays={[]}
        onRemoveOverlay={vi.fn()}
      />,
    );
    expect(screen.getByTestId("active-map-chip")).toHaveTextContent("Kartverket-Bergen");
  });

  it("shows no map chip when nothing is open", () => {
    render(<MapInfoStack active={null} extraOverlays={[]} onRemoveOverlay={vi.fn()} />);
    expect(screen.queryByTestId("active-map-chip")).not.toBeInTheDocument();
  });

  it("lists each stacked overlay with its own remove control", () => {
    render(
      <MapInfoStack
        active={mapState("m1", "Base")}
        extraOverlays={[mapState("o1", "Overlay one"), mapState("o2", "Overlay two")]}
        onRemoveOverlay={vi.fn()}
      />,
    );
    expect(screen.getByText("Overlay one")).toBeInTheDocument();
    expect(screen.getByText("Overlay two")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "removeOverlay" })).toHaveLength(2);
  });

  it("removes the overlay that was actually clicked", async () => {
    /* Several identical-looking chips are on screen; passing the wrong id would
       silently drop someone else's overlay. */
    const onRemoveOverlay = vi.fn();
    const user = userEvent.setup();
    render(
      <MapInfoStack
        active={null}
        extraOverlays={[mapState("o1", "First"), mapState("o2", "Second")]}
        onRemoveOverlay={onRemoveOverlay}
      />,
    );

    await user.click(screen.getAllByRole("button", { name: "removeOverlay" })[1]);
    expect(onRemoveOverlay).toHaveBeenCalledWith("o2");
  });

  it("lifts above the opacity panel only when one is showing", () => {
    /* The panel renders whenever a map or an overlay is present; with neither,
       this stack drops to the gutter. */
    const { container: withMap } = render(
      <MapInfoStack active={mapState("m1", "Base")} extraOverlays={[]} onRemoveOverlay={vi.fn()} />,
    );
    expect(withMap.firstElementChild?.className).toContain("5.25rem");

    const { container: empty } = render(
      <MapInfoStack active={null} extraOverlays={[]} onRemoveOverlay={vi.fn()} />,
    );
    expect(empty.firstElementChild?.className).toContain("0.75rem");
  });

  it("clears the cookie banner in both positions", () => {
    const { container } = render(
      <MapInfoStack active={null} extraOverlays={[]} onRemoveOverlay={vi.fn()} />,
    );
    expect(container.firstElementChild?.className).toContain("var(--consent-inset,0px)");
  });
});
