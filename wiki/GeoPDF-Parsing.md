# GeoPDF Parsing

Turning a georeferenced PDF into a Leaflet overlay happens **entirely in the
browser**. Nothing is uploaded to import a map.

## The modules

| Module                      | Responsibility                                          |
| --------------------------- | ------------------------------------------------------- |
| `lib/geoPdfParser.ts`       | Open the PDF, find its georeference, render and tile it |
| `lib/geoPdfParser.utils.ts` | Pure helpers, unit-tested separately                    |
| `lib/tileGrid.ts`           | Grid geometry and the render-scale decision             |
| `lib/mercator.ts`           | Web-Mercator maths                                      |
| `lib/uploadBudget.ts`       | How much this device can afford to render               |
| `lib/mapImport.ts`          | File-type routing (PDF vs GPX)                          |
| `lib/gpxParser.ts`          | GPX track parsing and bounds                            |
| `lib/uploadErrors.ts`       | The user-facing error taxonomy                          |

## Browser-only — this one bites

**`geoPdfParser.ts` must never be imported at module scope from SSR-reachable
code.** `pdfjs-dist` is lazy-loaded for exactly this reason. Importing it
eagerly breaks the SSR render on the Cloudflare Worker.

## The pipeline

1. **Route the file.** `mapImport.ts` accepts PDF and GPX
   (`SUPPORTED_MAP_ACCEPT`); anything else is rejected up front.
2. **Open the PDF** with a lazily imported `pdfjs-dist`.
3. **Find the georeference** and project it with `proj4` into the
   `GeoBounds` the rest of the app speaks (north / south / east / west). If
   there is none, `hasGeoref` is false and the UI offers manual alignment.
4. **Decide a render scale** — `computeUploadBudget()` and `chooseTileScale()`.
5. **Render and slice** into a `TileGrid`, one tile canvas at a time.
6. **Emit a `ParsedGeoPdf`** — a `tiles` grid (or a single `blob` for the legacy
   path), a `thumbnail`, `bounds`, `hasGeoref`, and the full pixel dimensions.

## The upload budget

`uploadBudget.ts` sizes the work to the device rather than to the file:

- `isMobileLike()` and `getDeviceMemoryGb()` characterise the device.
- `computeUploadBudget()` returns the pixel budget and a `RasterFormat`
  (`"png"` or `"jpeg"`).

A huge PDF on a low-memory phone is rendered at a **lower resolution** rather
than being allowed to crash the tab. Only when it cannot be handled at all does
the user get an error.

## Tiling

```ts
DEFAULT_TILE_SIZE = 1024;
```

| Helper                       | Purpose                                             |
| ---------------------------- | --------------------------------------------------- |
| `gridDimensions(...)`        | Rows and columns for a raster size                  |
| `tileRects(...)`             | The pixel rectangles to render                      |
| `tileBounds(...)`            | Geographic extent of one tile                       |
| `retileBounds(grid, bounds)` | Recompute tile bounds after a manual re-alignment   |
| `chooseTileScale(...)`       | Pick the render scale that fits a `TileScaleBudget` |

Rendering tile-by-tile keeps the memory peak at one tile canvas, not the whole
page. See [[Map Storage]] for how the grid is then stored.

## Mercator maths

Leaflet's `ImageOverlay` places an image between two lat/lng corners and
interpolates **linearly in screen space**. Latitude is not linear in
Web Mercator, so tile boundaries computed naively drift apart. `mercator.ts`
fixes that:

| Helper                            | Purpose                                      |
| --------------------------------- | -------------------------------------------- |
| `mercatorY` / `invMercatorY`      | Latitude to Mercator Y and back              |
| `projectIntoBounds(...)`          | Interpolate a sub-rectangle correctly        |
| `mercatorAspect(bounds)`          | Aspect ratio of a geographic box             |
| `lonToWorldX` / `latToWorldY`     | World-pixel coordinates at a zoom            |
| `fitZoom(bounds, maxPx, maxZoom)` | Largest zoom that fits within a pixel budget |

Tile bounds are interpolated in Mercator Y so adjacent tiles meet exactly.

## GPX

A `.gpx` has no page to render. `parseGpxDocument()` reads the track,
`boundsFromLatLngs(points, padFraction = 0.12)` computes bounds containing the
points with 12% padding, and the track is drawn over the online basemap — so a
GPX-only map has no offline imagery. A file with no usable track points is an
error, not an empty map.

Recording is the inverse: `positionToGpxPoint`, `buildGpx` and `downloadGpx` in
`lib/gpx.ts` turn captured GPS positions into a downloadable file. See
[[GPX Tracks]].

## Manual alignment

When `hasGeoref` is false the user places the map by hand
(`ManualAlignDialog.tsx`). The result is stored like any other map;
`retileBounds` recomputes tile geometry against the corrected bounds.

## Errors

`uploadErrors.ts` maps failures to the i18n keys the UI shows: `notPdf`,
`fileTooBigBody`, `renderFailed`, `noGeoref`, `gpxNoTrack`, `storageFull`,
`saveFailed`. Add new failure modes here rather than throwing raw strings —
every one needs an `en` and an `nb` key. See [[Internationalization]].

## Testing

The pure helpers — `tileGrid`, `mercator`, `uploadBudget`,
`geoPdfParser.utils`, `gpxParser`, `mapImport` — all have co-located unit tests
and are the cheapest place to pin behaviour. `scripts/inspect-geopdf.mjs` is a
handy CLI for poking at a real file.

## See also

- [[Map Storage]] · [[Uploading Maps]] · [[Testing]]
