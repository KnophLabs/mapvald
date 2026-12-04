import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ThemedPicture } from "./ThemedPicture";
import { Theme } from "@/types/Theme.types";
import type { CompanionScreenshot } from "../CompanionSection.types";

const screenshot: CompanionScreenshot = {
  light: { avif: "/l.avif", webp: "/l.webp" },
  dark: { avif: "/d.avif", webp: "/d.webp" },
  width: 100,
  height: 200,
  altKey: "alt",
};

describe("ThemedPicture", () => {
  it("renders the given sources with AVIF first and the alt text on the image", () => {
    render(
      <ThemedPicture
        sources={screenshot.dark}
        screenshot={screenshot}
        alt="A screenshot"
        theme={Theme.Dark}
        className="hidden dark:block"
      />,
    );
    const picture = screen.getByTestId("companion-screenshot-dark");
    expect(picture.tagName).toBe("PICTURE");
    expect(picture).toHaveClass("hidden", "dark:block");
    expect(picture.querySelector("source")).toHaveAttribute("srcset", "/d.avif");
    expect(screen.getByAltText("A screenshot")).toHaveAttribute("src", "/d.webp");
  });
});
