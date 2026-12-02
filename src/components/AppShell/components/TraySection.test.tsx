import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { TraySection } from "./TraySection";

describe("TraySection", () => {
  it("titles the group and renders its contents", () => {
    render(
      <TraySection title="Preferences">
        <button type="button">Theme</button>
      </TraySection>,
    );
    expect(screen.getByText("Preferences")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Theme" })).toBeInTheDocument();
  });

  it("uses the hero's eyebrow treatment", () => {
    /* Borrowed verbatim from the landing hero — it is what makes the tray read
       as the same product rather than a system menu. */
    render(
      <TraySection title="Account">
        <span />
      </TraySection>,
    );
    const eyebrow = screen.getByText("Account");
    expect(eyebrow.className).toContain("uppercase");
    expect(eyebrow.className).toContain("tracking-[0.18em]");
    expect(eyebrow.className).toContain("text-primary");
  });
});
