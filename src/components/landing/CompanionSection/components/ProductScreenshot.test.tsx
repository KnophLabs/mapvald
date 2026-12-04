import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ProductScreenshot } from "./ProductScreenshot";
import type { CompanionScreenshot } from "../CompanionSection.types";

const screenshot: CompanionScreenshot = {
  light: { avif: "/brands/example/light.avif", webp: "/brands/example/light.webp" },
  dark: { avif: "/brands/example/dark.avif", webp: "/brands/example/dark.webp" },
  width: 780,
  height: 1688,
  altKey: "companion.example.screenshotAlt",
};

describe("ProductScreenshot", () => {
  it("describes the screenshot rather than hiding it", () => {
    render(<ProductScreenshot screenshot={screenshot} />);
    const images = screen.getAllByAltText("companion.example.screenshotAlt");
    expect(images).toHaveLength(2);
  });

  it("shows the light copy only in light mode and the dark copy only in dark mode", () => {
    render(<ProductScreenshot screenshot={screenshot} />);
    expect(screen.getByTestId("companion-screenshot-light")).toHaveClass("block", "dark:hidden");
    expect(screen.getByTestId("companion-screenshot-dark")).toHaveClass("hidden", "dark:block");
  });

  it("offers AVIF first with a WebP fallback, for each theme", () => {
    render(<ProductScreenshot screenshot={screenshot} />);
    for (const [theme, sources] of [
      ["light", screenshot.light],
      ["dark", screenshot.dark],
    ] as const) {
      const picture = screen.getByTestId(`companion-screenshot-${theme}`);
      const source = picture.querySelector("source");
      expect(source).toHaveAttribute("type", "image/avif");
      expect(source).toHaveAttribute("srcset", sources.avif);
      expect(picture.querySelector("img")).toHaveAttribute("src", sources.webp);
    }
  });

  it("lazy-loads with the intrinsic size set, so the hidden theme's copy is never fetched and nothing shifts", () => {
    render(<ProductScreenshot screenshot={screenshot} />);
    for (const img of screen.getAllByRole("img")) {
      expect(img).toHaveAttribute("loading", "lazy");
      expect(img).toHaveAttribute("width", "780");
      expect(img).toHaveAttribute("height", "1688");
    }
  });
});
