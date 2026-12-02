import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  getActiveMapId,
  getMap,
  listMaps,
  newMapId,
  saveMap,
  setActiveMapId,
} from "@/lib/mapStore";
import { retileBounds } from "@/lib/tileGrid";
import type { ParsedGeoPdf, StoredMap } from "@/types/GeoPdf.types";
import { type ActiveMapState } from "../MapPage.types";

interface UseActiveMapOptions {
  /* Bumped whenever a newly-saved map should be fitted into view. */
  onFitOverlay: () => void;
}

interface UseActiveMap {
  active: ActiveMapState | null;
  setActive: React.Dispatch<React.SetStateAction<ActiveMapState | null>>;
  extraOverlays: ActiveMapState[];
  /* Save a parsed map, make it active, and fit it into view. */
  persistMap: (
    source: Pick<ParsedGeoPdf, "blob" | "tiles" | "thumbnail">,
    bounds: ParsedGeoPdf["bounds"],
    fileName: string,
    fileSizeBytes: number,
  ) => Promise<void>;
  overlayPickerOpen: boolean;
  setOverlayPickerOpen: (open: boolean) => void;
  availableMaps: StoredMap[];
  openOverlayPicker: () => Promise<void>;
  addOverlay: (map: StoredMap) => void;
  removeOverlay: (id: string) => void;
}

/* The maps currently on screen: the active one, plus any extra overlays stacked
 * on top of it.
 *
 * Every map that has a single blob gets an object URL, and every object URL here
 * is revoked exactly once — on replacement, on removal, and on unmount. Leaking
 * them pins the whole decoded image in memory, which on a phone with a 50 MB
 * chart is the difference between working and being killed by the OS. */
export const useActiveMap = ({ onFitOverlay }: UseActiveMapOptions): UseActiveMap => {
  const { t } = useTranslation();

  const [active, setActive] = useState<ActiveMapState | null>(null);
  const [extraOverlays, setExtraOverlays] = useState<ActiveMapState[]>([]);
  const [overlayPickerOpen, setOverlayPickerOpen] = useState<boolean>(false);
  const [availableMaps, setAvailableMaps] = useState<StoredMap[]>([]);

  /* Restore the last active map on mount. */
  useEffect(() => {
    let cancelled = false;
    void (async (): Promise<void> => {
      const id = await getActiveMapId();
      if (!id) return;
      const stored = await getMap(id);
      if (cancelled || !stored) return;
      const url = stored.blob ? URL.createObjectURL(stored.blob) : null;
      setActive({ map: stored, imageObjectUrl: url });
    })();
    return (): void => {
      cancelled = true;
    };
  }, []);

  /* Revoke the previous active map's URL when it is replaced or unmounted. */
  useEffect(() => {
    return (): void => {
      if (active?.imageObjectUrl) URL.revokeObjectURL(active.imageObjectUrl);
    };
  }, [active?.imageObjectUrl]);

  /* Revoke every extra overlay's URL on unmount. Read the latest set through a
   * ref: a [] dependency would close over the initial (empty) array and leak
   * every overlay added after mount. */
  const extraOverlaysRef = useRef(extraOverlays);
  extraOverlaysRef.current = extraOverlays;
  useEffect(() => {
    return (): void => {
      for (const overlay of extraOverlaysRef.current) {
        if (overlay.imageObjectUrl) URL.revokeObjectURL(overlay.imageObjectUrl);
      }
    };
  }, []);

  const persistMap = useCallback(
    async (
      source: Pick<ParsedGeoPdf, "blob" | "tiles" | "thumbnail">,
      bounds: ParsedGeoPdf["bounds"],
      fileName: string,
      fileSizeBytes: number,
    ): Promise<void> => {
      const stored: StoredMap = {
        id: newMapId(),
        name: fileName || t("untitledMap"),
        blob: source.blob,
        /* Recompute per-tile bounds from the final extent — required after a
         * manual alignment, where the tiles were rendered against a placeholder
         * extent and would otherwise sit in the wrong place. */
        tiles: source.tiles ? retileBounds(source.tiles, bounds) : undefined,
        thumbnail: source.thumbnail,
        bounds,
        fileSizeBytes,
        createdAt: Date.now(),
      };
      await saveMap(stored);
      await setActiveMapId(stored.id);
      /* A tiled map has no single blob — the tiled overlay owns its own URLs. */
      const url = stored.blob ? URL.createObjectURL(stored.blob) : null;
      if (active?.imageObjectUrl) URL.revokeObjectURL(active.imageObjectUrl);
      setActive({ map: stored, imageObjectUrl: url });
      onFitOverlay();
    },
    [active?.imageObjectUrl, onFitOverlay, t],
  );

  const openOverlayPicker = useCallback(async (): Promise<void> => {
    const all = await listMaps();
    /* Offering a map that is already on screen would silently do nothing. */
    const used = new Set<string>([
      active?.map.id ?? "",
      ...extraOverlays.map((overlay) => overlay.map.id),
    ]);
    setAvailableMaps(all.filter((map) => !used.has(map.id)));
    setOverlayPickerOpen(true);
  }, [active, extraOverlays]);

  const addOverlay = (map: StoredMap): void => {
    const url = map.blob ? URL.createObjectURL(map.blob) : null;
    setExtraOverlays((previous) => [...previous, { map, imageObjectUrl: url }]);
    setOverlayPickerOpen(false);
  };

  const removeOverlay = (id: string): void => {
    setExtraOverlays((previous) => {
      const removed = previous.find((overlay) => overlay.map.id === id);
      if (removed?.imageObjectUrl) URL.revokeObjectURL(removed.imageObjectUrl);
      return previous.filter((overlay) => overlay.map.id !== id);
    });
  };

  return {
    active,
    setActive,
    extraOverlays,
    persistMap,
    overlayPickerOpen,
    setOverlayPickerOpen,
    availableMaps,
    openOverlayPicker,
    addOverlay,
    removeOverlay,
  };
};
