import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppShell } from "./AppShell";

vi.mock("@tanstack/react-router", () => ({
  /* Spreads the rest rather than naming three props: the tray sets data-testid
     and className on its Links, and a mock that silently drops them makes an
     assertion fail for a reason that has nothing to do with the component. */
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
  useRouterState: (): string => "/app",
  useNavigate: () => vi.fn(),
}));

vi.mock("../../assets/mapvald-logo.svg", () => ({ default: "logo.svg" }));

/* LanguageToggle pulls in src/lib/i18n, which resolves the locale from a request
   cookie at module scope and throws outside the server runtime. It isn't under
   test here — LanguageToggle.test.tsx covers it — so stub it at the import
   boundary, the same way this suite has always stubbed the language control. */
vi.mock("@/components/LanguageToggle", () => ({
  LanguageToggle: (): React.ReactElement => <div data-testid="language-toggle" />,
}));

const openTray = async (): Promise<void> => {
  render(
    <AppShell>
      <p>content</p>
    </AppShell>,
  );
  await userEvent.click(screen.getByRole("button", { name: /nav.menuTitle/ }));
};

describe("AppShell navigation", () => {
  it("offers the menu at every width, because the tray is the only navigation", () => {
    render(
      <AppShell>
        <p>content</p>
      </AppShell>,
    );
    /* There is exactly one trigger — not a wide bar plus a collapsed one. A
       second would mean the two-navigation-model split had come back. */
    expect(screen.getAllByTestId("open-menu")).toHaveLength(1);
  });

  it("keeps the shell chrome out of the bar", () => {
    render(
      <AppShell>
        <p>content</p>
      </AppShell>,
    );
    /* The preferences moved into the tray, so nothing but the wordmark and the
       menu button should be reachable before it opens. */
    expect(screen.queryByTestId("language-toggle")).not.toBeInTheDocument();
    expect(screen.queryByRole("radiogroup", { name: "theme.label" })).not.toBeInTheDocument();
  });
});

describe("AppShell menu tray", () => {
  it("routes to the reference pages that are otherwise footer-only", async () => {
    await openTray();
    const about = screen.getByRole("navigation", { name: "nav.aboutLabel" });
    const hrefs = Array.from(about.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/how-it-works", "/terms", "/privacy"]);
  });

  it("carries the version, because installed-PWA users never reach the footer", async () => {
    await openTray();
    expect(screen.getByTestId("app-version")).toHaveTextContent(/^v\d+\.\d+\.\d+/);
  });

  it("credits the creator with a link out to Knoph Labs", async () => {
    await openTray();
    expect(screen.getByRole("link", { name: "Knoph Labs AS" })).toHaveAttribute(
      "href",
      "https://knophlabs.no",
    );
  });

  it("keeps the primary nav separate from the reference links", async () => {
    await openTray();
    /* Two labelled navs, so screen readers can tell "go somewhere" from
       "read the fine print". */
    const main = screen.getByRole("navigation", { name: "nav.mainLabel" });
    expect(Array.from(main.querySelectorAll("a")).map((a) => a.getAttribute("href"))).toEqual([
      "/app",
      "/dashboard",
      "/settings",
    ]);
  });

  it("carries the preferences the bar no longer shows", async () => {
    await openTray();
    /* The app screens have no footer, so the tray is the only place a signed-in
       user can reach these at all. */
    expect(screen.getByRole("radiogroup", { name: "theme.label" })).toBeInTheDocument();
    expect(screen.getByTestId("language-toggle")).toBeInTheDocument();
  });

  it("marks the route currently rendering", async () => {
    await openTray();
    /* useRouterState is stubbed to "/app". */
    const active = screen.getByTestId("tray-nav-app");
    expect(active.className).toContain("bg-primary/10");
    expect(screen.getByTestId("tray-nav-dashboard").className).not.toContain("bg-primary/10");
  });

  it("closes the tray when a reference link is followed", async () => {
    await openTray();
    const about = screen.getByRole("navigation", { name: "nav.aboutLabel" });
    /* getByRole rather than a cast: if the link ever goes missing this reports
       what it looked for, instead of throwing somewhere inside userEvent. */
    await userEvent.click(within(about).getByRole("link", { name: "footerPrivacy" }));
    expect(screen.queryByRole("navigation", { name: "nav.aboutLabel" })).not.toBeInTheDocument();
  });
});

/* Viewport sizing.
 *
 * This pins a CSS class rather than behaviour, which is normally a smell — but
 * the bug is only observable when mobile browser chrome is visible, and neither
 * jsdom nor Playwright simulates a URL bar. A Playwright viewport has no chrome,
 * so `100vh` and the visible height are identical there and an e2e assertion
 * would pass equally before and after the fix. Pinning the unit that actually
 * differs is the only assertion here that can fail.
 *
 * The bug: `100vh` on mobile is the LARGE viewport (URL bar hidden), so with the
 * bar showing the document was ~60-90px taller than the visible area. The map
 * page scrolled by that much and the opacity slider, anchored to the bottom, sat
 * off screen until you scrolled — then appeared to fix itself once the bar
 * auto-hid. */
describe("AppShell viewport height", () => {
  it("sizes the map page to the dynamic viewport and does not scroll", () => {
    render(
      <AppShell compact>
        <div />
      </AppShell>,
    );
    const root = screen.getByTestId("app-shell");
    expect(root.className).toContain("h-dvh");
    expect(root.className).toContain("overflow-hidden");
    /* vh would reintroduce the off-screen slider. */
    expect(root.className).not.toContain("h-screen");
  });

  it("lets ordinary pages grow past the dynamic viewport", () => {
    render(
      <AppShell>
        <div />
      </AppShell>,
    );
    const root = screen.getByTestId("app-shell");
    expect(root.className).toContain("min-h-dvh");
    expect(root.className).not.toContain("h-dvh ");
  });
});
