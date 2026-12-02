import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InstallSection } from "./InstallSection";

const promptInstall = vi.fn();
let mockState = {
  canInstall: false,
  isStandalone: false,
  isIos: false,
  installed: false,
  promptInstall,
};
vi.mock("../../hooks/usePwaInstall", () => ({
  usePwaInstall: () => mockState,
}));

beforeEach(() => {
  vi.clearAllMocks();
  mockState = {
    canInstall: false,
    isStandalone: false,
    isIos: false,
    installed: false,
    promptInstall,
  };
});

describe("InstallSection", () => {
  it("renders nothing when install isn't possible", () => {
    const { container } = render(<InstallSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders an install button when installable and triggers the prompt", async () => {
    mockState = { ...mockState, canInstall: true };
    render(<InstallSection />);
    await userEvent.click(screen.getByTestId("install-section-button"));
    expect(promptInstall).toHaveBeenCalledOnce();
  });

  it("hides once installed / running standalone", () => {
    mockState = { ...mockState, canInstall: true, installed: true };
    const { container } = render(<InstallSection />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows iOS instructions without an install button on iOS", () => {
    mockState = { ...mockState, isIos: true };
    render(<InstallSection />);
    /* i18n mock returns the key, so the iOS body key proves the hint rendered. */
    expect(screen.getByText("install.iosBody")).toBeInTheDocument();
    expect(screen.queryByTestId("install-section-button")).toBeNull();
  });
});
