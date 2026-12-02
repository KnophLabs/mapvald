import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const setLocale = vi.fn();

/* lib/i18n resolves the locale from a request cookie at module scope, which
   throws outside the server runtime. Stub the module rather than the component
   under test, so the toggle's own wiring to setLocale is still exercised. */
vi.mock("@/lib/i18n", () => ({
  setLocale: (locale: string) => setLocale(locale),
  SupportedLocale: { En: "en", Nb: "nb" },
}));

import { LanguageToggle } from "./LanguageToggle";

beforeEach(() => {
  setLocale.mockClear();
});

describe("LanguageToggle", () => {
  it("exposes both languages as a labelled radiogroup", () => {
    render(<LanguageToggle id="TrayLanguageToggle" />);

    expect(screen.getByRole("radiogroup", { name: "language" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "English" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Norsk bokmål" })).toBeInTheDocument();
  });

  it("names each option in full while showing the short form", () => {
    /* The pill has room for two letters; a screen reader should still hear the
       language, not "EN". */
    render(<LanguageToggle id="TrayLanguageToggle" />);
    const norwegian = screen.getByRole("radio", { name: "Norsk bokmål" });
    expect(norwegian).toHaveTextContent("NO");
  });

  it("marks the active language from i18n", () => {
    /* The global mock reports language "en". */
    render(<LanguageToggle id="TrayLanguageToggle" />);
    expect(screen.getByRole("radio", { name: "English" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Norsk bokmål" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("switches the locale when the other language is picked", async () => {
    const user = userEvent.setup();
    render(<LanguageToggle id="TrayLanguageToggle" />);

    await user.click(screen.getByRole("radio", { name: "Norsk bokmål" }));

    expect(setLocale).toHaveBeenCalledWith("nb");
  });

  it("builds its test ids from the id it was given", () => {
    /* Required because a responsive layout can mount this twice; fixed ids
       would collide in the document. */
    render(<LanguageToggle id="FooterLanguageToggle" />);
    expect(screen.getByTestId("FooterLanguageToggle-en")).toBeInTheDocument();
    expect(screen.getByTestId("FooterLanguageToggle-nb")).toBeInTheDocument();
  });
});
