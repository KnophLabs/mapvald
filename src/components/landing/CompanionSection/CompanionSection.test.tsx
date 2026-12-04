import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { CompanionSection } from "./CompanionSection";
import { COMPANION_PROJECTS } from "./companionProjects";

describe("CompanionSection", () => {
  it("is a labelled region headed by its title, with the intro beneath", () => {
    render(<CompanionSection />);
    const region = screen.getByRole("region", { name: "companion.title" });
    expect(within(region).getByRole("heading", { level: 2 })).toHaveTextContent("companion.title");
    expect(within(region).getByText("companion.intro")).toBeInTheDocument();
  });

  it("renders one card per companion project", () => {
    render(<CompanionSection />);
    const cards = screen.getAllByTestId(/^companion-card-/);
    expect(cards).toHaveLength(COMPANION_PROJECTS.length);
  });

  it("links to MatePoints with referral parameters, in a new tab", () => {
    render(<CompanionSection />);
    const link = screen.getByRole("link", { name: "MatePoints" });
    const url = new URL(link.getAttribute("href") ?? "");
    expect(url.origin).toBe("https://matepoints.app");
    expect(url.searchParams.get("utm_source")).toBe("mapvald");
    expect(url.searchParams.get("utm_medium")).toBe("referral");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    /* A followed link is the point of the section; nofollow would void it. */
    expect(link.getAttribute("rel")).not.toContain("nofollow");
  });

  it("has exactly one outbound link per product, so crawlers see one anchor", () => {
    render(<CompanionSection />);
    expect(screen.getAllByRole("link")).toHaveLength(COMPANION_PROJECTS.length);
  });

  it("serves the logo and screenshots from this app rather than hotlinking them", () => {
    render(<CompanionSection />);
    const card = screen.getByTestId("companion-card-matepoints");
    const sources = Array.from(card.querySelectorAll("img, source")).map(
      (el) => el.getAttribute("src") ?? el.getAttribute("srcset") ?? "",
    );
    expect(sources.length).toBeGreaterThan(0);
    for (const src of sources) expect(src.startsWith("/brands/")).toBe(true);
  });
});
