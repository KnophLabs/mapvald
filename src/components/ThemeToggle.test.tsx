import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ThemeToggle } from "./ThemeToggle";

/* The toggle drives the real theme store rather than a mock, so these cases
 * cover the wiring as well as the markup: a click has to reach localStorage and
 * the <html> class, which is the whole point of the control. */
beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.classList.remove("dark");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ThemeToggle", () => {
  it("exposes both themes as a labelled radiogroup", () => {
    render(<ThemeToggle id="ThemeToggle" />);

    expect(screen.getByRole("radiogroup", { name: "theme.label" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "theme.light" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "theme.dark" })).toBeInTheDocument();
  });

  it("marks the current theme as checked", () => {
    render(<ThemeToggle id="ThemeToggle" />);

    /* matchMedia is mocked to `matches: false` globally, so light is current. */
    expect(screen.getByRole("radio", { name: "theme.light" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("radio", { name: "theme.dark" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("switches the document to dark and persists the choice", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle id="ThemeToggle" />);

    await user.click(screen.getByRole("radio", { name: "theme.dark" }));

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem("mapvald.theme")).toBe("dark");
    expect(screen.getByRole("radio", { name: "theme.dark" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("switches back to light", async () => {
    const user = userEvent.setup();
    render(<ThemeToggle id="ThemeToggle" />);

    await user.click(screen.getByRole("radio", { name: "theme.dark" }));
    await user.click(screen.getByRole("radio", { name: "theme.light" }));

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(window.localStorage.getItem("mapvald.theme")).toBe("light");
  });

  it("renders the stored theme on mount rather than the default", () => {
    window.localStorage.setItem("mapvald.theme", "dark");
    render(<ThemeToggle id="ThemeToggle" />);

    expect(screen.getByRole("radio", { name: "theme.dark" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("shows text beside the glyphs only when labels is set", () => {
    const { unmount } = render(<ThemeToggle id="ThemeToggle" />);
    /* Icon-only: the accessible name comes from aria-label, so query the DOM for
     * visible text rather than the name. */
    expect(screen.getByRole("radiogroup")).not.toHaveTextContent("theme.light");
    unmount();

    render(<ThemeToggle id="ThemeToggle" labels />);
    expect(screen.getByRole("radiogroup")).toHaveTextContent("theme.light");
  });
});
