import { describe, it, expect, beforeEach, vi } from "vitest";
import { render } from "@testing-library/react";

import { AnalyticsGate } from "./AnalyticsGate";
import { CONSENT_KEY } from "@/lib/consent";

const loadAnalytics = vi.fn();
const disableAnalytics = vi.fn();
vi.mock("@/lib/analytics", () => ({
  loadAnalytics: () => loadAnalytics(),
  disableAnalytics: () => disableAnalytics(),
}));

describe("AnalyticsGate", () => {
  beforeEach(() => {
    localStorage.clear();
    loadAnalytics.mockClear();
    disableAnalytics.mockClear();
  });

  it("does nothing while the visitor is undecided", () => {
    render(<AnalyticsGate />);
    expect(loadAnalytics).not.toHaveBeenCalled();
    expect(disableAnalytics).not.toHaveBeenCalled();
  });

  it("loads analytics when consent was granted", () => {
    localStorage.setItem(CONSENT_KEY, "granted");
    render(<AnalyticsGate />);
    expect(loadAnalytics).toHaveBeenCalledTimes(1);
    expect(disableAnalytics).not.toHaveBeenCalled();
  });

  it("tears analytics down when consent was denied", () => {
    localStorage.setItem(CONSENT_KEY, "denied");
    render(<AnalyticsGate />);
    expect(disableAnalytics).toHaveBeenCalledTimes(1);
    expect(loadAnalytics).not.toHaveBeenCalled();
  });
});
