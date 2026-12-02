import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { AppMapSkeleton, MapAreaSkeleton } from "./PageSkeletons";

/* AppMapSkeleton is mounted two different ways and one of them was wrong.
 *
 * As the route's pendingComponent it stands alone, so it must draw its own
 * header and size itself to the viewport. But app.tsx also rendered it as a
 * ClientOnly fallback INSIDE an AppShell that had already drawn the header —
 * making the fallback one header taller than its container, with the shell's
 * overflow-hidden clipping the bottom off.
 *
 * MapAreaSkeleton is the embedded form. These tests pin the distinction, because
 * the two are easy to swap by accident and the symptom is subtle. */
describe("map skeletons", () => {
  describe("MapAreaSkeleton (embedded inside AppShell)", () => {
    it("draws no header of its own", () => {
      render(<MapAreaSkeleton />);
      expect(screen.queryByRole("banner")).toBeNull();
    });

    it("fills its container rather than the viewport", () => {
      render(<MapAreaSkeleton />);
      const root = screen.getByTestId("map-area-skeleton");
      expect(root.className).toContain("h-full");
      /* A viewport height here is what made the embedded fallback overflow. */
      expect(root.className).not.toContain("h-dvh");
      expect(root.className).not.toContain("h-screen");
    });

    it("carries a stable id", () => {
      render(<MapAreaSkeleton />);
      expect(screen.getByTestId("map-area-skeleton").id).toBe("MapAreaSkeleton");
    });
  });

  describe("AppMapSkeleton (standalone route fallback)", () => {
    it("draws its own header, because nothing else has", () => {
      render(<AppMapSkeleton />);
      expect(screen.getByRole("banner")).toBeInTheDocument();
    });

    it("sizes itself to the dynamic viewport", () => {
      render(<AppMapSkeleton />);
      const root = screen.getByTestId("app-map-skeleton");
      expect(root.className).toContain("h-dvh");
      /* vh would overflow on mobile while the URL bar is showing. */
      expect(root.className).not.toContain("h-screen");
    });

    it("carries a stable id", () => {
      render(<AppMapSkeleton />);
      expect(screen.getByTestId("app-map-skeleton").id).toBe("AppMapSkeleton");
    });

    /* Exactly one header: the standalone form reuses MapAreaSkeleton for the
     * body, so a regression that nested the wrong one would show up here. */
    it("does not double up the header", () => {
      render(<AppMapSkeleton />);
      expect(screen.getAllByRole("banner")).toHaveLength(1);
    });
  });
});
