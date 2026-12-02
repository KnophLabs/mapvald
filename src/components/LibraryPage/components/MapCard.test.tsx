import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { MapCard } from "./MapCard";
import type { StoredMap } from "@/types/GeoPdf.types";

const storedMap = (overrides: Partial<StoredMap> = {}): StoredMap =>
  ({
    id: "m1",
    name: "Kartverket-Bergen",
    thumbnail: new Blob(["x"], { type: "image/png" }),
    bounds: { north: 1, south: 0, east: 1, west: 0 },
    fileSizeBytes: 12.4 * 1024 * 1024,
    createdAt: 0,
    ...overrides,
  }) as StoredMap;

const props = {
  activating: false,
  otherActivating: false,
  onActivate: vi.fn(),
  onRename: vi.fn(),
  onDelete: vi.fn(),
};

describe("MapCard", () => {
  it("shows the map's name and size", () => {
    render(<MapCard {...props} map={storedMap()} />);
    expect(screen.getByTestId("map-card-name")).toHaveTextContent("Kartverket-Bergen");
    expect(screen.getByText("12.4 MB")).toBeInTheDocument();
  });

  it("labels every icon action", () => {
    /* A grid of these renders the same glyphs per card; without names a
       screen-reader user cannot tell one card's delete from another's. */
    render(<MapCard {...props} map={storedMap()} />);
    expect(screen.getByRole("button", { name: "actions.rename" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "actions.delete" })).toBeInTheDocument();
  });

  it("activates the map", async () => {
    const onActivate = vi.fn();
    const user = userEvent.setup();
    render(<MapCard {...props} map={storedMap()} onActivate={onActivate} />);

    await user.click(screen.getByTestId("map-activate"));
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it("has no cloud sync action", () => {
    render(<MapCard {...props} map={storedMap()} />);
    expect(screen.queryByTestId("map-sync")).not.toBeInTheDocument();
  });

  it("blocks opening while a different map is opening", () => {
    render(<MapCard {...props} map={storedMap()} otherActivating />);
    expect(screen.getByTestId("map-activate")).toBeDisabled();
  });
});
