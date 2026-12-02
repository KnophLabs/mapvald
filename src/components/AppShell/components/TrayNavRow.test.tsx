import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MapPin } from "lucide-react";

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

import { TrayNavRow } from "./TrayNavRow";

describe("TrayNavRow", () => {
  it("renders a link when given a destination", () => {
    render(<TrayNavRow to="/app" label="Open map" Icon={MapPin} />);
    expect(screen.getByRole("link", { name: /Open map/ })).toHaveAttribute("href", "/app");
  });

  it("renders a button when there is nowhere to go", () => {
    /* Sign out and the upgrade nudge act rather than navigate, and a link with
       no href is not operable by keyboard. */
    render(<TrayNavRow label="Sign out" Icon={MapPin} />);
    expect(screen.getByRole("button", { name: /Sign out/ })).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("calls back when activated", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<TrayNavRow label="Sign out" Icon={MapPin} onClick={onClick} />);

    await user.click(screen.getByRole("button", { name: /Sign out/ }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("marks the active row with a wash and the locator diamond", () => {
    const { container } = render(<TrayNavRow to="/app" label="Open map" Icon={MapPin} active />);
    const row = screen.getByRole("link", { name: /Open map/ });
    /* --secondary is only a shade off --background here, so a plain hover fill
       would not read as selection; the wash plus the hairline is what does. */
    expect(row.className).toContain("bg-primary/10");
    expect(row.className).toContain("ring-primary/25");
    expect(container.querySelector(".rotate-45")).toBeInTheDocument();
  });

  it("leaves the inactive row without the diamond", () => {
    const { container } = render(<TrayNavRow to="/app" label="Open map" Icon={MapPin} />);
    expect(container.querySelector(".rotate-45")).not.toBeInTheDocument();
  });

  it("drops the glyph for reference links", () => {
    /* The About group is type-only, so the legal links read as reference rather
       than as more navigation. */
    const { container } = render(<TrayNavRow to="/terms" label="Terms" variant="reference" />);
    expect(container.querySelector("svg")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Terms" }).className).toContain("text-xs");
  });

  it("stays a comfortable touch target in every variant", () => {
    /* Tapped one-handed in the field, so 44px is a floor, not a preference —
       including for the smaller reference links. */
    render(<TrayNavRow to="/terms" label="Terms" variant="reference" />);
    expect(screen.getByRole("link", { name: "Terms" }).className).toContain("min-h-11");
  });
});
