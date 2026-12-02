# Map Storage

Mapvald is **local-only**. A map lives on the device that imported it, in the
browser's IndexedDB, and renders with no network. There is no server copy and no
sync — which also means **clearing browser data deletes the maps**, with nowhere
to restore them from.

## IndexedDB

`src/lib/mapStore.ts` wraps `idb-keyval`. Keys are namespaced:

```text
mapvald.map.<mapId>     one StoredMap
mapvald.activeMapId     which map is currently active
```

API: `saveMap`, `getMap`, `deleteMap`, `listMaps`, `setActiveMapId`,
`getActiveMapId`, `renameMap`, plus `newMapId` for fresh ids.

`newMapId` uses `crypto.randomUUID` where available and otherwise builds a v4
UUID from `crypto.getRandomValues`, because `randomUUID` is missing in insecure
contexts — for example the dev server opened over plain HTTP on a LAN address
for phone testing. `listMaps` returns maps newest first, and `deleteMap` also
clears the active pointer if it pointed at the deleted map.

## The `StoredMap` shape

```ts
interface StoredMap {
  id: string;
  name: string;
  blob?: Blob; /* legacy single-raster overlay */
  tiles?: TileGrid; /* tiled overlay */
  thumbnail: Blob;
  bounds: GeoBounds;
  fileSizeBytes: number;
  createdAt: number;
}
```

Defined in `src/types/GeoPdf.types.ts`.

> **Exactly one of `blob` and `tiles` is set.** Consumers branch on `tiles` and
> fall back to `blob`. Single-blob maps are legacy PDF imports, GPX basemaps,
> and small manually-aligned maps; new PDF imports are tiled.

## Why tiles

Rendering a whole PDF page to one canvas peaked memory hard enough to crash
mobile browsers. A `TileGrid` slices the raster into a grid, so the peak is one
small tile canvas rather than the full page — which both fixes the OOM and
allows a **higher** render resolution, so maps come out crisper.

Each `MapTile` carries its pixel rectangle and its own `bounds`, interpolated in
**Web-Mercator Y** so the tiles line up exactly under a Leaflet `ImageOverlay`.

## Storage limits

The browser decides how much IndexedDB space an origin gets. When a write is
refused, the import fails with the _Storage full_ error (see
[[Uploading Maps]]); the user frees space by deleting maps they no longer need.

## Deleting

Deletion is permanent — there is no backup to fall back on.

## See also

- [[GeoPDF Parsing]] · [[Architecture]] · [[Uploading Maps]]
