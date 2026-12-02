import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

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

import { AppHeader } from "./AppHeader";

describe("AppHeader", () => {
  it("carries the wordmark home and the menu button, and nothing else", () => {
    render(<AppHeader onOpenMenu={vi.fn()} />);

    expect(screen.getByRole("link", { name: /appName/ })).toHaveAttribute("href", "/");
    expect(screen.getByTestId("open-menu")).toBeInTheDocument();
    /* The nav links, the language select and the auth control all moved into
       the tray. Any of them back in the bar means two navigation models again. */
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("opens the tray when the menu button is pressed", async () => {
    const onOpenMenu = vi.fn();
    const user = userEvent.setup();
    render(<AppHeader onOpenMenu={onOpenMenu} />);

    await user.click(screen.getByTestId("open-menu"));
    expect(onOpenMenu).toHaveBeenCalledTimes(1);
  });

  it("names the menu button by its visible word", () => {
    /* An aria-label of "Open menu" over a button reading "Menu" makes the two
       disagree, so voice control has nothing to match (WCAG 2.5.3). */
    render(<AppHeader onOpenMenu={vi.fn()} />);
    const button = screen.getByTestId("open-menu");
    expect(button).toHaveAccessibleName("nav.menuTitle");
    expect(button).not.toHaveAttribute("aria-label");
  });

  it("uses the shorter bar on the map page", () => {
    /* The map is height-constrained and never scrolls, so the bar gives back
       8px there. */
    const { container: normal } = render(<AppHeader onOpenMenu={vi.fn()} />);
    expect(normal.querySelector("header")?.className).toContain("h-16");

    const { container: compact } = render(<AppHeader compact onOpenMenu={vi.fn()} />);
    expect(compact.querySelector("header")?.className).toContain("h-14");
  });

  it("lets the map show through the bar", () => {
    /* Translucent with a blur rather than opaque, so the map is not cut off by
       a solid band across the top. */
    const { container } = render(<AppHeader compact onOpenMenu={vi.fn()} />);
    const header = container.querySelector("header");
    expect(header?.className).toContain("bg-card/80");
    expect(header?.className).toContain("backdrop-blur");
  });
});
