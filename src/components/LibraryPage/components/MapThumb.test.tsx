import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";

import { MapThumb } from "./MapThumb";
import type { StoredMap } from "@/types/GeoPdf.types";

const createObjectURL = vi.fn(() => "blob:fake");
const revokeObjectURL = vi.fn();

beforeEach(() => {
  createObjectURL.mockClear();
  revokeObjectURL.mockClear();
  vi.stubGlobal("URL", { ...URL, createObjectURL, revokeObjectURL });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const storedMap = (): StoredMap =>
  ({ id: "m1", name: "Kartverket-Bergen", thumbnail: new Blob(["x"]) }) as StoredMap;

describe("MapThumb", () => {
  it("renders the thumbnail with the map's name as its alt text", () => {
    render(<MapThumb map={storedMap()} />);
    expect(screen.getByRole("img", { name: "Kartverket-Bergen" })).toHaveAttribute(
      "src",
      "blob:fake",
    );
  });

  it("reserves a fixed 4:3 box so the grid does not reflow", () => {
    /* The placeholder and the image share the ratio, so a library of these
       settles into its final layout before any thumbnail decodes. */
    render(<MapThumb map={storedMap()} />);
    expect(screen.getByRole("img").className).toContain("aspect-[4/3]");
  });

  it("revokes its object URL on unmount", () => {
    /* A grid of these leaks a decoded image each without it, which on a phone
       holding large charts is the difference between working and being killed. */
    const { unmount } = render(<MapThumb map={storedMap()} />);
    expect(revokeObjectURL).not.toHaveBeenCalled();

    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:fake");
  });

  it("revokes the OLD url when the thumbnail changes, not the new one", () => {
    /* Both renders used to mint the same "blob:fake", so a call count alone
       passed even if the component revoked the URL it had just created —
       which would blank the image it was about to show. Distinct URLs are what
       make the assertion mean anything. */
    createObjectURL.mockReturnValueOnce("blob:first").mockReturnValueOnce("blob:second");
    const { rerender } = render(<MapThumb map={storedMap()} />);
    rerender(<MapThumb map={{ ...storedMap(), thumbnail: new Blob(["y"]) } as StoredMap} />);

    expect(revokeObjectURL).toHaveBeenCalledWith("blob:first");
    expect(revokeObjectURL).not.toHaveBeenCalledWith("blob:second");
  });

  it("loads lazily, since a library can hold many", () => {
    render(<MapThumb map={storedMap()} />);
    expect(screen.getByRole("img")).toHaveAttribute("loading", "lazy");
  });
});
