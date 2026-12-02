import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { CookieConsentBanner } from "./CookieConsentBanner";
import { CONSENT_KEY } from "@/lib/consent";

/* Link needs a router; stub it to a plain anchor (same pattern as AppShell test). */
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children?: React.ReactNode }): React.ReactElement => (
    <a href={to}>{children}</a>
  ),
}));

/* Control whether analytics is "configured" per test. */
const isAnalyticsConfigured = vi.fn(() => true);
vi.mock("@/lib/analytics", () => ({
  isAnalyticsConfigured: () => isAnalyticsConfigured(),
}));

describe("CookieConsentBanner", () => {
  beforeEach(() => {
    localStorage.clear();
    isAnalyticsConfigured.mockReturnValue(true);
  });

  it("renders nothing when analytics isn't configured", () => {
    isAnalyticsConfigured.mockReturnValue(false);
    render(<CookieConsentBanner />);
    expect(screen.queryByTestId("cookie-consent")).not.toBeInTheDocument();
  });

  it("shows to an undecided visitor with equal-weight accept and reject", () => {
    render(<CookieConsentBanner />);
    expect(screen.getByTestId("cookie-consent")).toBeInTheDocument();
    /* Both are real buttons — refusing must be no harder than accepting. */
    expect(screen.getByRole("button", { name: "consent.accept" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "consent.reject" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "consent.privacyLink" })).toHaveAttribute(
      "href",
      "/privacy",
    );
  });

  it("stores granted and hides itself on accept", async () => {
    render(<CookieConsentBanner />);
    await userEvent.click(screen.getByRole("button", { name: "consent.accept" }));
    expect(localStorage.getItem(CONSENT_KEY)).toBe("granted");
    expect(screen.queryByTestId("cookie-consent")).not.toBeInTheDocument();
  });

  it("stores denied and hides itself on reject", async () => {
    render(<CookieConsentBanner />);
    await userEvent.click(screen.getByRole("button", { name: "consent.reject" }));
    expect(localStorage.getItem(CONSENT_KEY)).toBe("denied");
    expect(screen.queryByTestId("cookie-consent")).not.toBeInTheDocument();
  });

  it("stays hidden once decided, until re-opened", () => {
    localStorage.setItem(CONSENT_KEY, "denied");
    render(<CookieConsentBanner />);
    expect(screen.queryByTestId("cookie-consent")).not.toBeInTheDocument();
  });
});
