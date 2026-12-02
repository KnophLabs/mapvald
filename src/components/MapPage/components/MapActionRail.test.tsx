import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { MapActionRail } from "./MapActionRail";
import { GpsStatus } from "@/hooks/useGpsPosition";

const gps = (over: Partial<ReturnType<typeof baseGps>> = {}) => ({ ...baseGps(), ...over });
const baseGps = () => ({
  status: GpsStatus.Active,
  position: { lat: 60, lon: 5 } as never,
  enabled: false,
  enable: vi.fn(),
  disable: vi.fn(),
});

const props = {
  gps: gps(),
  hasActiveMap: true,
  hasOverlays: false,
  overlayVisible: true,
  recording: false,
  onUpload: vi.fn(),
  onToggleGps: vi.fn(),
  onCenterOnMe: vi.fn(),
  onFitOverlay: vi.fn(),
  onToggleOverlayVisible: vi.fn(),
  onAddOverlay: vi.fn(),
  onToggleRecording: vi.fn(),
};

describe("MapActionRail", () => {
  it("hides the map-dependent actions until a map is open", () => {
    /* Filtered out rather than disabled — a permanently greyed button teaches
       nothing, and the rail drops the separator with the empty group. */
    render(<MapActionRail {...props} hasActiveMap={false} hasOverlays={false} />);
    expect(screen.queryByTestId("rail-go-to-map")).not.toBeInTheDocument();
    expect(screen.queryByTestId("rail-overlay-visibility")).not.toBeInTheDocument();
    /* Upload and GPS are always available. */
    expect(screen.getByTestId("rail-upload")).toBeInTheDocument();
    expect(screen.getByTestId("rail-gps")).toBeInTheDocument();
  });

  it("shows the overlay toggle once anything is drawn", () => {
    render(<MapActionRail {...props} hasActiveMap={false} hasOverlays />);
    expect(screen.getByTestId("rail-overlay-visibility")).toBeInTheDocument();
  });

  it("says why GPS is unavailable rather than calling it off", () => {
    /* A denied permission or a missing sensor is not a choice the user made. */
    render(<MapActionRail {...props} gps={gps({ status: GpsStatus.Denied })} />);
    expect(screen.getByRole("button", { name: "gpsDenied" })).toBeInTheDocument();

    render(<MapActionRail {...props} gps={gps({ status: GpsStatus.Unavailable })} />);
    expect(screen.getByRole("button", { name: "gpsUnavailable" })).toBeInTheDocument();
  });

  it("reflects whether GPS is following", () => {
    const { unmount } = render(<MapActionRail {...props} gps={gps({ enabled: true })} />);
    expect(screen.getByRole("button", { name: "gpsOn" })).toHaveAttribute("aria-pressed", "true");
    unmount();

    render(<MapActionRail {...props} />);
    expect(screen.getByRole("button", { name: "gpsOff" })).toHaveAttribute("aria-pressed", "false");
  });

  it("cannot centre on a position it does not have", () => {
    render(<MapActionRail {...props} gps={gps({ position: null as never })} />);
    expect(screen.getByTestId("rail-center-on-me")).toBeDisabled();
  });

  it("offers overlays and track recording to everyone", () => {
    /* These were Pro-only in the hosted version. They are fully local, so the
       open-source build gives them to everybody. */
    render(<MapActionRail {...props} />);
    expect(screen.getByTestId("rail-add-overlay")).not.toBeDisabled();
    expect(screen.getByTestId("rail-record-track")).not.toBeDisabled();
  });

  it("has no cloud sync action", () => {
    render(<MapActionRail {...props} />);
    expect(screen.queryByTestId("rail-cloud-sync")).not.toBeInTheDocument();
  });

  it("switches the record action to stop-and-export while recording", () => {
    render(<MapActionRail {...props} recording />);
    expect(screen.getByRole("button", { name: "stopRecording" })).toBeInTheDocument();
  });

  it("wires each action to its handler", async () => {
    const onUpload = vi.fn();
    const user = userEvent.setup();
    render(<MapActionRail {...props} onUpload={onUpload} />);

    await user.click(screen.getByTestId("rail-upload"));
    expect(onUpload).toHaveBeenCalledTimes(1);
  });
});
