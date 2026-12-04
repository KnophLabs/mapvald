import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CompanionCard } from "./CompanionCard";
import type { CompanionProject } from "../CompanionSection.types";

const project: CompanionProject = {
  slug: "example",
  name: "Example",
  href: "https://example.test/?utm_source=mapvald",
  host: "example.test",
  logoSrc: "/brands/example.svg",
  bodyKey: "companion.example.body",
  highlightKeys: ["companion.example.highlights.one", "companion.example.highlights.two"],
  screenshot: {
    light: { avif: "/brands/example/light.avif", webp: "/brands/example/light.webp" },
    dark: { avif: "/brands/example/dark.avif", webp: "/brands/example/dark.webp" },
    width: 780,
    height: 1688,
    altKey: "companion.example.screenshotAlt",
  },
};

describe("CompanionCard", () => {
  it("makes only the product name the link, so the anchor text is the name", () => {
    render(<CompanionCard project={project} />);
    const link = screen.getByRole("link");
    /* No aria-label override: the accessible name comes from the text, which
     * is also what a crawler reads. */
    expect(link).not.toHaveAttribute("aria-label");
    expect(link).toHaveTextContent(/^Example$/);
    expect(link).toHaveAttribute("href", project.href);
    expect(link).toHaveAttribute("id", "companion-example-link");
  });

  it("puts the link inside the card's heading", () => {
    render(<CompanionCard project={project} />);
    expect(screen.getByRole("heading", { level: 3 })).toContainElement(screen.getByRole("link"));
  });

  it("stretches the link over the card so the whole card is the tap target", () => {
    render(<CompanionCard project={project} />);
    expect(screen.getByTestId("companion-card-example")).toHaveClass("relative");
    expect(screen.getByRole("link")).toHaveClass("after:absolute", "after:inset-0");
  });

  it("describes the link with the one-liner and the new-tab hint", () => {
    render(<CompanionCard project={project} />);
    expect(screen.getByRole("link")).toHaveAccessibleDescription(
      "companion.example.body companion.opensInNewTab",
    );
  });

  it("lists each highlight", () => {
    render(<CompanionCard project={project} />);
    const list = screen.getByTestId("companion-highlights-example");
    expect(list.querySelectorAll("li")).toHaveLength(2);
    expect(list).toHaveTextContent("companion.example.highlights.one");
    expect(list).toHaveTextContent("companion.example.highlights.two");
  });

  it("shows the destination host so the visitor knows where it goes", () => {
    render(<CompanionCard project={project} />);
    expect(screen.getByTestId("companion-card-example")).toHaveTextContent("example.test");
  });

  it("hides the logo from assistive tech, since the name beside it says the same", () => {
    render(<CompanionCard project={project} />);
    const logo = screen.getByTestId("companion-card-example").querySelector('img[src$=".svg"]');
    expect(logo).toHaveAttribute("alt", "");
  });
});
