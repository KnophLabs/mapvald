import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Layers } from "lucide-react";

import { MapChip, MapChipTone } from "./MapChip";

describe("MapChip", () => {
  it("shows its label", () => {
    render(<MapChip>Kartverket-Bergen.pdf</MapChip>);
    expect(screen.getByText("Kartverket-Bergen.pdf")).toBeInTheDocument();
  });

  it("has no dismiss button unless one is wanted", () => {
    /* The active map's chip is a label, not a control — a stray X on it would
       suggest the map can be closed from there. */
    render(<MapChip>Kartverket-Bergen.pdf</MapChip>);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("dismisses when asked to", async () => {
    const onRemove = vi.fn();
    const user = userEvent.setup();
    render(
      <MapChip Icon={Layers} onRemove={onRemove} removeLabel="Remove overlay">
        Overlay 1
      </MapChip>,
    );

    await user.click(screen.getByRole("button", { name: "Remove overlay" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("names what it removes, not just 'Remove'", () => {
    /* Several overlay chips can be on screen at once; identical buttons give a
       screen-reader user no way to tell which is which. */
    render(
      <MapChip onRemove={vi.fn()} removeLabel="Remove overlay">
        Overlay 1
      </MapChip>,
    );
    expect(screen.getByRole("button", { name: "Remove overlay" })).toBeInTheDocument();
  });

  it("falls back to a generic remove label", () => {
    render(<MapChip onRemove={vi.fn()}>Overlay 1</MapChip>);
    expect(screen.getByRole("button", { name: "actions.remove" })).toBeInTheDocument();
  });

  it("uses the destructive fill while recording", () => {
    /* Recording is the one thing on the map that keeps consuming battery until
       it is stopped, so it is the one chip that shouts. */
    const { container } = render(<MapChip tone={MapChipTone.Recording}>Recording… 128</MapChip>);
    expect(container.firstElementChild?.className).toContain("bg-destructive/95");
  });

  it("lifts off the map with a blur rather than a scrim", () => {
    const { container } = render(<MapChip>Kartverket-Bergen.pdf</MapChip>);
    expect(container.firstElementChild?.className).toContain("bg-card/95");
    expect(container.firstElementChild?.className).toContain("backdrop-blur");
  });
});
