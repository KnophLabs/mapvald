import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { CookieSettingsButton } from "./CookieSettingsButton";

const isAnalyticsConfigured = vi.fn(() => true);
vi.mock("@/lib/analytics", () => ({
  isAnalyticsConfigured: () => isAnalyticsConfigured(),
}));

const openConsentSettings = vi.fn();
vi.mock("@/lib/consent", () => ({
  openConsentSettings: () => openConsentSettings(),
}));

describe("CookieSettingsButton", () => {
  beforeEach(() => {
    isAnalyticsConfigured.mockReturnValue(true);
    openConsentSettings.mockReset();
  });

  it("renders nothing when analytics isn't configured", () => {
    isAnalyticsConfigured.mockReturnValue(false);
    render(<CookieSettingsButton />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("re-opens the consent banner when clicked", async () => {
    render(<CookieSettingsButton />);
    await userEvent.click(screen.getByRole("button", { name: "consent.manage" }));
    expect(openConsentSettings).toHaveBeenCalledTimes(1);
  });

  /* The app tray is a Radix Sheet at z-[2000]/z-[2001]; the banner is z-[1300].
   * Reopening from inside an open tray puts the banner behind the overlay, so
   * the tray has to close FIRST — ordering is the whole point, not just that
   * both ran. */
  it("runs onActivate before re-opening, so the caller can close its overlay", async () => {
    const order: string[] = [];
    const onActivate = vi.fn(() => void order.push("onActivate"));
    openConsentSettings.mockImplementation(() => void order.push("open"));

    render(<CookieSettingsButton onActivate={onActivate} />);
    await userEvent.click(screen.getByRole("button", { name: "consent.manage" }));

    expect(order).toEqual(["onActivate", "open"]);
  });

  it("still re-opens when no onActivate is supplied", async () => {
    render(<CookieSettingsButton />);
    await userEvent.click(screen.getByRole("button", { name: "consent.manage" }));
    expect(openConsentSettings).toHaveBeenCalledTimes(1);
  });

  it("does not render, so never calls onActivate, when analytics is unconfigured", async () => {
    isAnalyticsConfigured.mockReturnValue(false);
    const onActivate = vi.fn();
    render(<CookieSettingsButton onActivate={onActivate} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(onActivate).not.toHaveBeenCalled();
  });
});
