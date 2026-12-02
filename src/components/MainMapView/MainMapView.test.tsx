import { describe, it, expect, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { MainMapView } from "./MainMapView";

/* Leaflet is heavy + DOM-driven; stub it so this stays a fast smoke test that
 * the component mounts and composes its hooks without throwing. Every Leaflet
 * factory returns one chainable node. */
vi.mock("leaflet/dist/leaflet.css", () => ({}));
vi.mock("leaflet", () => {
  const node: Record<string, unknown> = {};
  const chain = (): typeof node => node;
  for (const m of [
    "setView",
    "addTo",
    "fitBounds",
    "remove",
    "setOpacity",
    "setLatLng",
    "getBounds",
  ]) {
    node[m] = vi.fn(chain);
  }
  node.getZoom = vi.fn(() => 5);
  return {
    map: vi.fn(() => node),
    tileLayer: vi.fn(() => node),
    layerGroup: vi.fn(() => node),
    imageOverlay: vi.fn(() => node),
    polyline: vi.fn(() => node),
    marker: vi.fn(() => node),
    latLngBounds: vi.fn(() => node),
    divIcon: vi.fn(() => ({})),
  };
});

describe("MainMapView", () => {
  it("mounts and renders the map container", async () => {
    render(
      <MainMapView
        active={null}
        opacity={0.6}
        gpsPosition={null}
        centerOnMeNonce={0}
        fitOverlayNonce={0}
      />,
    );
    expect(document.getElementById("MainMapView")).toBeInTheDocument();
    /* Let the async (mocked) Leaflet init settle so React state updates flush. */
    await act(async () => {
      await Promise.resolve();
    });
  });
});
