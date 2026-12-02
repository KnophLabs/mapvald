import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Route } from "./privacy";

/* The route imports ../lib/i18n purely for its init side effect; that module
 * runs server-only cookie reads at load, which throw in jsdom. Stub it out. */
vi.mock("../lib/i18n", () => ({}));

/* Drive the language switch in the route component. Prefixed `mock` so Vitest
 * allows it inside the hoisted factory below. */
let mockLanguage = "en";
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string): string => key,
    i18n: { changeLanguage: vi.fn(), language: mockLanguage },
  }),
}));

/* The whole point of these tests: drive isAnalyticsConfigured() both ways. */
const isAnalyticsConfigured = vi.fn(() => true);
vi.mock("../lib/analytics", () => ({
  isAnalyticsConfigured: () => isAnalyticsConfigured(),
}));

/* Stub the router so createFileRoute returns the config verbatim (exposing the
 * component) and Link renders as a plain anchor — no RouterProvider needed. */
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (config: unknown) => config,
  Link: ({ children }: { children?: React.ReactNode }): React.ReactElement => <a>{children}</a>,
}));

/* Render only the article content; the shell pulls in unrelated chrome. */
vi.mock("../components/landing/InfoPageShell", () => ({
  InfoPageShell: ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }): React.ReactElement => (
    <div>
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

const Privacy = (Route as unknown as { component: () => React.ReactElement }).component;

describe("Privacy route", () => {
  beforeEach(() => {
    isAnalyticsConfigured.mockReturnValue(true);
    mockLanguage = "en";
  });

  it("renders the English privacy policy", () => {
    render(<Privacy />);
    expect(screen.getByRole("heading", { level: 1, name: "Privacy" })).toBeInTheDocument();
  });

  it("renders the Norwegian privacy policy", () => {
    mockLanguage = "nb";
    render(<Privacy />);
    expect(screen.getByRole("heading", { level: 1, name: "Personvern" })).toBeInTheDocument();
  });

  describe("analytics section is gated on VITE_GA_MEASUREMENT_ID", () => {
    it("describes Google Analytics when it is configured (en)", () => {
      render(<Privacy />);
      expect(
        screen.getByRole("heading", { name: /Analytics \(Google Analytics\)/i }),
      ).toBeInTheDocument();
      expect(screen.getByText(/Analytics is optional and off by default/i)).toBeInTheDocument();
      /* The lead-in that only makes sense alongside the section above it. */
      expect(screen.getByText(/Aside from the optional analytics cookies/i)).toBeInTheDocument();
    });

    /* Without the guard the policy promised a cookie banner, a Reject button and
     * a "Cookie settings" link that render nothing when no measurement id is
     * set — a reader would go looking for controls that do not exist. */
    it("says nothing about Google Analytics when it is unconfigured (en)", () => {
      isAnalyticsConfigured.mockReturnValue(false);
      render(<Privacy />);
      expect(
        screen.queryByRole("heading", { name: /Analytics \(Google Analytics\)/i }),
      ).not.toBeInTheDocument();
      expect(screen.queryByText(/Google Analytics/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/cookie banner/i)).not.toBeInTheDocument();
      /* The dangling back-reference must go too. */
      expect(
        screen.queryByText(/Aside from the optional analytics cookies/i),
      ).not.toBeInTheDocument();
      /* …but the rest of the policy still renders. */
      expect(
        screen.getByRole("heading", { name: /What we store on your device/i }),
      ).toBeInTheDocument();
      expect(screen.getByText(/Mapvald only stores what's needed/i)).toBeInTheDocument();
    });

    it("describes Google Analytics when it is configured (nb)", () => {
      mockLanguage = "nb";
      render(<Privacy />);
      expect(
        screen.getByRole("heading", { name: /Analyse \(Google Analytics\)/i }),
      ).toBeInTheDocument();
      expect(screen.getByText(/Bortsett fra de valgfrie analyse/i)).toBeInTheDocument();
    });

    it("says nothing about Google Analytics when it is unconfigured (nb)", () => {
      mockLanguage = "nb";
      isAnalyticsConfigured.mockReturnValue(false);
      render(<Privacy />);
      expect(
        screen.queryByRole("heading", { name: /Analyse \(Google Analytics\)/i }),
      ).not.toBeInTheDocument();
      expect(screen.queryByText(/Google Analytics/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Bortsett fra de valgfrie analyse/i)).not.toBeInTheDocument();
      /* The V2 word order changes without the fronted adverbial. */
      expect(screen.getByText(/Mapvald lagrer kun det som trengs/i)).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { name: /Hva vi lagrer på enheten din/i }),
      ).toBeInTheDocument();
    });
  });
});
