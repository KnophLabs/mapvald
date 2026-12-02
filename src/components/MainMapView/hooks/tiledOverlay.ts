import type { Map as LeafletMap, ImageOverlay, LatLngBounds } from "leaflet";
import type { GeoBounds, MapTile, TileGrid } from "../../../types/GeoPdf.types";

type LeafletModule = typeof import("leaflet");

/* A uniform handle over "the overlay for one map", so useMapOverlays can treat a
 * legacy single-image map and a tiled map the same way. */
export interface OverlayController {
  setOpacity: (o: number) => void;
  getBounds: () => LatLngBounds;
  remove: () => void;
}

const toLatLngBounds = (L: LeafletModule, b: GeoBounds): LatLngBounds =>
  L.latLngBounds([b.south, b.west], [b.north, b.east]);

/* Legacy path: one image stretched over the whole map bounds. */
export const createSingleOverlay = (
  L: LeafletModule,
  map: LeafletMap,
  url: string,
  bounds: GeoBounds,
  opts: { opacity: number },
): OverlayController => {
  const ov = L.imageOverlay(url, toLatLngBounds(L, bounds), {
    opacity: opts.opacity,
    interactive: false,
  }).addTo(map);
  return {
    setOpacity: (o) => {
      ov.setOpacity(o);
    },
    getBounds: () => ov.getBounds(),
    remove: () => {
      ov.remove();
    },
  };
};

/* Above this many tiles intersecting the (padded) viewport we're zoomed out far
 * enough that the whole-map thumbnail reads fine and mounting every tile would
 * decode the full resolution at once — so we show the thumbnail instead. Sized
 * to comfortably cover a large screen's worth of 1024px tiles when zoomed in. */
const TILE_MOUNT_CAP = 24;

interface MountedTile {
  overlay: ImageOverlay;
  url: string;
}

/* Tiled path: a single-zoom grid of pre-rendered tiles.
 *
 * Display memory is bounded by only ever mounting the tiles in (or just around)
 * the viewport, and by falling back to the lightweight thumbnail when zoomed out
 * (where every tile would otherwise intersect). Thumbnail and tiles are mutually
 * exclusive — never both visible — so the opacity slider can't double-blend. */
export const createTiledOverlay = (
  L: LeafletModule,
  map: LeafletMap,
  grid: TileGrid,
  thumbnail: Blob,
  fullBounds: GeoBounds,
  opts: { opacity: number },
): OverlayController => {
  let opacity = opts.opacity;
  const fullLatLng = toLatLngBounds(L, fullBounds);
  const mounted = new Map<string, MountedTile>();
  const key = (t: MapTile): string => `${t.row}_${t.col}`;

  /* Whole-map fallback layer (low-res). Kept mounted; its opacity is toggled to
   * 0 while high-res tiles are showing. */
  const thumbUrl = URL.createObjectURL(thumbnail);
  const thumbOverlay = L.imageOverlay(thumbUrl, fullLatLng, {
    opacity,
    interactive: false,
    zIndex: 1,
  }).addTo(map);

  const cullAll = (): void => {
    for (const [k, m] of mounted) {
      m.overlay.remove();
      URL.revokeObjectURL(m.url);
      mounted.delete(k);
    }
  };

  const sync = (): void => {
    const view = map.getBounds().pad(0.15);
    const visible = grid.tiles.filter((t) => view.intersects(toLatLngBounds(L, t.bounds)));

    /* Zoomed out (or huge page): thumbnail only, no per-tile decode. */
    if (visible.length > TILE_MOUNT_CAP) {
      thumbOverlay.setOpacity(opacity);
      cullAll();
      return;
    }

    /* Zoomed in: high-res tiles only, hide the thumbnail. */
    thumbOverlay.setOpacity(0);
    const wanted = new Set<string>();
    for (const t of visible) {
      const k = key(t);
      wanted.add(k);
      if (!mounted.has(k)) {
        const url = URL.createObjectURL(t.blob);
        const overlay = L.imageOverlay(url, toLatLngBounds(L, t.bounds), {
          opacity,
          interactive: false,
          zIndex: 2,
        }).addTo(map);
        mounted.set(k, { overlay, url });
      }
    }
    for (const [k, m] of mounted) {
      if (!wanted.has(k)) {
        m.overlay.remove();
        URL.revokeObjectURL(m.url);
        mounted.delete(k);
      }
    }
  };

  const onMove = (): void => sync();
  map.on("moveend", onMove);
  map.on("zoomend", onMove);
  sync();

  return {
    setOpacity: (o) => {
      opacity = o;
      /* Only whichever layer is currently the visible one tracks the slider; the
       * hidden thumbnail stays at 0 until the next sync decides otherwise. */
      if (mounted.size > 0) {
        thumbOverlay.setOpacity(0);
        for (const m of mounted.values()) m.overlay.setOpacity(o);
      } else {
        thumbOverlay.setOpacity(o);
      }
    },
    getBounds: () => fullLatLng,
    remove: () => {
      map.off("moveend", onMove);
      map.off("zoomend", onMove);
      cullAll();
      thumbOverlay.remove();
      URL.revokeObjectURL(thumbUrl);
    },
  };
};
