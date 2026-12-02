import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Route } from "./settings";

vi.mock("../lib/i18n", () => ({}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string): string => key, i18n: { language: "en" } }),
}));

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (config: unknown) => config,
}));

/* The page chrome is irrelevant here; only the settings sections are under test. */
vi.mock("../components/AppShell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }): React.ReactElement => <>{children}</>,
}));
vi.mock("../components/LanguageSwitcher", () => ({ LanguageSwitcher: () => null }));
vi.mock("../components/skeletons/PageSkeletons", () => ({ SettingsSkeleton: () => null }));

const SettingsPage = (Route as unknown as { component: () => React.ReactElement }).component;

describe("Settings", () => {
  it("offers appearance, language and about — and nothing account-related", () => {
    const { container } = render(<SettingsPage />);

    expect(container.querySelector("#SettingsAppearance")).toBeInTheDocument();
    expect(container.querySelector("#SettingsLanguage")).toBeInTheDocument();
    expect(container.querySelector("#SettingsAbout")).toBeInTheDocument();
    /* Mapvald has no accounts; a sign-in or billing panel would lead nowhere. */
    expect(container.querySelector("#SettingsAccount")).not.toBeInTheDocument();
  });

  it("links to the public source repository in a new tab", () => {
    render(<SettingsPage />);

    const link = screen.getByTestId("settings-source-link");
    expect(link).toHaveAttribute("href", "https://github.com/KnophLabs/mapvald");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer");
  });
});
