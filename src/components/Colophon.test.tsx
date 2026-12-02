import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { CreatorLine, VersionStamp } from "./Colophon";

describe("CreatorLine", () => {
  it("credits Knoph Labs with an off-site link and the org number", () => {
    render(<CreatorLine />);
    const link = screen.getByRole("link", { name: "Knoph Labs AS" });
    expect(link).toHaveAttribute("href", "https://knophlabs.no");
    /* noreferrer alongside a _blank target — without it the new tab can reach
       back through window.opener. */
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByText(/Org\. 937 285 124/)).toBeInTheDocument();
  });

  it("stamps the current year", () => {
    render(<CreatorLine />);
    expect(screen.getByText(String(new Date().getFullYear()))).toBeInTheDocument();
  });
});

describe("VersionStamp", () => {
  it("shows the version baked in from package.json at build time", () => {
    render(<VersionStamp />);
    /* __APP_VERSION__ is injected via the vitest `define`; assert a real semver
       so a missing/empty version (broken injection) fails the test. */
    expect(screen.getByTestId("app-version")).toHaveTextContent(/^v\d+\.\d+\.\d+/);
  });
});
