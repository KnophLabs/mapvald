import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const h = vi.hoisted(() => ({
  recorder: {
    recording: false,
    trackPoints: [] as Array<{ lat: number; lon: number }>,
    toggle: vi.fn(),
  },
  active: null as unknown,
  persistMap: vi.fn(),
}));

vi.mock("@/components/MainMapView", () => ({
  MainMapView: (): React.ReactElement => <div data-testid="main-map-view" />,
}));
vi.mock("@/components/ClientOnly", () => ({
  ClientOnly: ({ children }: { children: React.ReactNode }): React.ReactNode => children,
}));
vi.mock("@/components/UploadMapDialog", () => ({
  UploadMapDialog: (): React.ReactElement => <div data-testid="upload-dialog" />,
}));
vi.mock("@/components/ManualAlignDialog", () => ({
  ManualAlignDialog: ({ open }: { open: boolean }): React.ReactElement | null =>
    open ? <div data-testid="manual-align" /> : null,
}));
vi.mock("./components/OverlayPickerDialog", () => ({
  OverlayPickerDialog: (): React.ReactElement => <div data-testid="overlay-picker" />,
}));
vi.mock("@/components/UpgradeBanner", () => ({
  UpgradeBanner: (): React.ReactElement => <div data-testid="upgrade-banner" />,
}));

vi.mock("@/hooks/useGpsPosition", async (orig) => ({
  ...(await orig<typeof import("@/hooks/useGpsPosition")>()),
  useGpsPosition: () => ({
    status: "ACTIVE",
    position: null,
    enabled: false,
    enable: vi.fn(),
    disable: vi.fn(),
  }),
}));

vi.mock("./hooks/useMapPreferences", () => ({
  useMapPreferences: () => ({
    opacity: 0.75,
    setOpacity: vi.fn(),
    overlayVisible: true,
    setOverlayVisible: vi.fn(),
  }),
}));
vi.mock("./hooks/useActiveMap", () => ({
  useActiveMap: () => ({
    active: h.active,
    setActive: vi.fn(),
    extraOverlays: [],
    persistMap: h.persistMap,
    overlayPickerOpen: false,
    setOverlayPickerOpen: vi.fn(),
    availableMaps: [],
    openOverlayPicker: vi.fn(),
    addOverlay: vi.fn(),
    removeOverlay: vi.fn(),
  }),
}));
vi.mock("./hooks/useTrackRecording", () => ({ useTrackRecording: () => h.recorder }));

import { MapPage } from "./MapPage";

beforeEach(() => {
  h.recorder = { recording: false, trackPoints: [], toggle: vi.fn() };
  h.active = null;
});

describe("MapPage", () => {
  it("draws the map and its rail", () => {
    render(<MapPage />);
    expect(screen.getByTestId("main-map-view")).toBeInTheDocument();
    expect(screen.getByTestId("map-tool-rail")).toBeInTheDocument();
  });

  it("shows the recording chip with a live point count only while recording", () => {
    const { unmount } = render(<MapPage />);
    expect(screen.queryByTestId("recording-chip")).not.toBeInTheDocument();
    unmount();

    h.recorder = { recording: true, trackPoints: [{ lat: 1, lon: 2 }], toggle: vi.fn() };
    render(<MapPage />);
    expect(screen.getByTestId("recording-chip")).toHaveTextContent("1");
  });

  it("shows the opacity panel only when something is drawn", () => {
    /* With no map and no overlays there is nothing to fade. */
    const { unmount } = render(<MapPage />);
    expect(screen.queryByTestId("opacity-value")).not.toBeInTheDocument();
    unmount();

    h.active = { map: { id: "m1", name: "Chart" }, imageObjectUrl: null };
    render(<MapPage />);
    expect(screen.getByTestId("opacity-value")).toBeInTheDocument();
  });

  it("keeps the manual-alignment dialog closed until a map needs placing", () => {
    render(<MapPage />);
    expect(screen.queryByTestId("manual-align")).not.toBeInTheDocument();
  });
});
