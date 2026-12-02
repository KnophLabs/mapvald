import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    ...rest
  }: {
    to: string;
    children?: React.ReactNode;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>): React.ReactElement => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("../../../assets/mapvald-logo.svg", () => ({ default: "logo.svg" }));

/* lib/i18n resolves the locale from a request cookie at module scope and throws
   outside the server runtime; LanguageToggle.test.tsx covers the control. */
vi.mock("@/components/LanguageToggle", () => ({
  LanguageToggle: (): React.ReactElement => <div data-testid="language-toggle" />,
}));

import { AppMenuTray } from "./AppMenuTray";

const renderTray = (): void => {
  render(<AppMenuTray open onOpenChange={vi.fn()} pathname="/app" />);
};

describe("AppMenuTray", () => {
  it("marks the route currently rendering", () => {
    renderTray();
    expect(screen.getByTestId("tray-nav-app").className).toContain("bg-primary/10");
    expect(screen.getByTestId("tray-nav-settings").className).not.toContain("bg-primary/10");
  });

  it("names itself for assistive tech", () => {
    /* Radix requires a title on its Dialog, and without one the tray announces
       as an unlabelled dialog. */
    renderTray();
    expect(screen.getByText("nav.menuTitle")).toBeInTheDocument();
  });

  it("keeps the decorative ground out of the accessibility tree", () => {
    renderTray();
    /* The Sheet portals to document.body, so the render container is empty —
       query the document instead. The topo lines and the hero glow are texture;
       announcing them would put two meaningless nodes ahead of the navigation. */
    expect(document.querySelector(".topo-lines")).toHaveAttribute("aria-hidden", "true");
  });

  it("has no account actions, because Mapvald has no accounts", () => {
    renderTray();
    expect(screen.queryByText("nav.sectionAccount")).not.toBeInTheDocument();
    expect(screen.queryByText("nav.signIn")).not.toBeInTheDocument();
  });
});
