import { describe, it, expect, beforeEach, vi } from "vitest";

/* Back idb-keyval with an in-memory Map so the store logic (key prefixing,
 * filtering, sorting, active-pointer bookkeeping) is exercised without a real
 * IndexedDB. */
const { store } = vi.hoisted(() => ({ store: new Map<string, unknown>() }));
vi.mock("idb-keyval", () => ({
  get: async (k: string) => store.get(k),
  set: async (k: string, v: unknown) => {
    store.set(k, v);
  },
  del: async (k: string) => {
    store.delete(k);
  },
  keys: async () => [...store.keys()],
}));

import {
  saveMap,
  getMap,
  deleteMap,
  listMaps,
  setActiveMapId,
  getActiveMapId,
  renameMap,
  newMapId,
} from "./mapStore";
import type { StoredMap, TileGrid } from "../types/GeoPdf.types";

const makeMap = (id: string, createdAt: number, name = "m"): StoredMap => ({
  id,
  name,
  blob: new Blob(),
  thumbnail: new Blob(),
  bounds: { north: 1, south: 0, east: 1, west: 0 },
  fileSizeBytes: 1,
  createdAt,
});

const makeTiledMap = (id: string): StoredMap => {
  const tiles: TileGrid = {
    tileSize: 1024,
    cols: 2,
    rows: 1,
    fullWidthPx: 2048,
    fullHeightPx: 1024,
    format: "jpeg",
    tiles: [
      {
        row: 0,
        col: 0,
        x: 0,
        y: 0,
        widthPx: 1024,
        heightPx: 1024,
        bounds: { north: 1, south: 0, east: 0.5, west: 0 },
        blob: new Blob(["a"]),
      },
      {
        row: 0,
        col: 1,
        x: 1024,
        y: 0,
        widthPx: 1024,
        heightPx: 1024,
        bounds: { north: 1, south: 0, east: 1, west: 0.5 },
        blob: new Blob(["b"]),
      },
    ],
  };
  return {
    id,
    name: "tiled",
    tiles,
    thumbnail: new Blob(["t"]),
    bounds: { north: 1, south: 0, east: 1, west: 0 },
    fileSizeBytes: 2,
    createdAt: 1,
  };
};

beforeEach(() => store.clear());

describe("mapStore", () => {
  it("saves and reads a map", async () => {
    await saveMap(makeMap("a", 1));
    expect((await getMap("a"))?.id).toBe("a");
    expect(await getMap("missing")).toBeUndefined();
  });

  it("lists only map entries, newest first, ignoring the active-id key", async () => {
    await saveMap(makeMap("a", 1));
    await saveMap(makeMap("b", 3));
    await saveMap(makeMap("c", 2));
    await setActiveMapId("a");
    expect((await listMaps()).map((m) => m.id)).toEqual(["b", "c", "a"]);
  });

  it("clears the active pointer when the active map is deleted", async () => {
    await saveMap(makeMap("a", 1));
    await setActiveMapId("a");
    await deleteMap("a");
    expect(await getMap("a")).toBeUndefined();
    expect(await getActiveMapId()).toBeNull();
  });

  it("keeps the active pointer when a different map is deleted", async () => {
    await saveMap(makeMap("a", 1));
    await saveMap(makeMap("b", 2));
    await setActiveMapId("a");
    await deleteMap("b");
    expect(await getActiveMapId()).toBe("a");
  });

  it("renames an existing map and no-ops for a missing one", async () => {
    await saveMap(makeMap("a", 1, "old"));
    await renameMap("a", "new");
    expect((await getMap("a"))?.name).toBe("new");
    await expect(renameMap("missing", "x")).resolves.toBeUndefined();
  });

  it("newMapId returns a unique, valid v4 UUID (works in insecure contexts)", () => {
    const id = newMapId();
    /* Must be a real UUID even where crypto.randomUUID is unavailable
     * (plain-HTTP LAN access during phone testing). */
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(newMapId()).not.toBe(newMapId());
  });

  it("round-trips a tiled map (no blob, tiles array of Blobs survives)", async () => {
    await saveMap(makeTiledMap("t"));
    const got = await getMap("t");
    expect(got?.blob).toBeUndefined();
    expect(got?.tiles?.tiles).toHaveLength(2);
    expect(got?.tiles?.cols).toBe(2);
    expect(got?.tiles?.tiles[1].bounds.west).toBe(0.5);
    expect(got?.tiles?.tiles[0].blob).toBeInstanceOf(Blob);
  });
});
