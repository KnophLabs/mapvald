import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { SiteFooter } from "./SiteFooter";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children?: React.ReactNode }): React.ReactElement => (
    <a href={to}>{children}</a>
  ),
}));

vi.mock("../../assets/mapvald-logo.svg", () => ({ default: "logo.svg" }));
vi.mock("@/assets/mapvald-logo.svg", () => ({ default: "logo.svg" }));

/* LanguageToggle pulls in src/lib/i18n, which resolves the locale from a request
   cookie at module scope and throws outside the server runtime.
   LanguageToggle.test.tsx covers the control itself. */
vi.mock("../LanguageToggle", () => ({
  LanguageToggle: (): React.ReactElement => <div data-testid="language-toggle" />,
}));

describe("SiteFooter", () => {
  it("carries the preference controls, since the marketing pages have no app bar", () => {
    /* Same pair the app's menu tray offers, from the same components — so a
       visitor who has not signed in can still switch either, and the two
       surfaces cannot drift apart. */
    render(<SiteFooter />);
    expect(screen.getByRole("radiogroup", { name: "theme.label" })).toBeInTheDocument();
    expect(screen.getByTestId("language-toggle")).toBeInTheDocument();
  });

  it("renders the brand and all legal/info nav links", () => {
    render(<SiteFooter />);
    expect(screen.getByText("Mapvald")).toBeInTheDocument();
    for (const key of ["footerHowItWorks", "footerTerms", "footerPrivacy"]) {
      const link = screen.getByText(key).closest("a");
      expect(link).toBeInTheDocument();
    }
  });

  it("shows the app version chip (baked in from package.json at build time)", () => {
    render(<SiteFooter />);
    /* __APP_VERSION__ is injected via the vitest `define`; assert a real semver
       so a missing/empty version (broken injection) fails the test. */
    expect(screen.getByTestId("app-version")).toHaveTextContent(/^v\d+\.\d+\.\d+/);
  });
});
