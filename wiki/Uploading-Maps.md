# Uploading Maps

Mapvald imports two file types: **GeoPDF** (`.pdf`) and **GPX** (`.gpx`).

## What happens to a PDF

1. The PDF is parsed **in your browser** — it is never uploaded to import it.
2. Mapvald looks for geographic reference data and derives the map's bounds
   (north / south / east / west).
3. The page is rendered to images and sliced into a **grid of tiles**.
4. The tiles, a thumbnail and the bounds are saved to your device.

Tiling is why large maps work on a phone: rendering one small tile at a time
keeps the memory peak low, where rendering the whole page at once used to crash
mobile browsers. It also allows a higher render resolution, so the map is
sharper. See [[GeoPDF Parsing]] for the mechanics.

### The progress bar

The dialog names the step it is on — _Reading file…_, _Extracting
georeference…_, _Rendering map tiles…_, _Creating thumbnail…_ — because parsing
a large GeoPDF is slow enough that silence reads as a hang.

**Only tiling shows a percentage.** It is the one step that knows its own
fraction, because it counts rectangles as it renders them. Every other step
reports a rough position on entry and then works for an unknown length of time,
so its bar runs as a sliding segment instead. A number that sits at "20%" for
several seconds is worse than honest motion — it looks stalled.

`ParseProgress.measurable` in `src/lib/geoPdfParser.ts` is what carries this
distinction to the UI.

## When a PDF has no georeference

If Mapvald cannot find geographic data in the PDF, it says so rather than
guessing. You then have two options:

- **Align it manually.** Drag and scale the map image until it sits correctly
  over the base map, and save. The result is stored like any other map.
- **Use a different export.** Many mapping tools can export a _georeferenced_
  PDF; a plain print-to-PDF usually loses that data.

## Size limits and the upload budget

Mapvald sizes each import to the device it is running on, using available memory
and whether the device looks mobile. A very large PDF on a low-memory phone is
rendered at a lower resolution rather than being allowed to crash the tab.

If a file is too large to handle at all, you get an explicit error — see the
table below. The practical advice is to **crop the map to the area you need**
before exporting it.

## GPX files

A `.gpx` import is different: there is no page to render. Mapvald reads the
track points, computes bounds that contain them with a little padding, and shows
the track over an online basemap.

Because there is no image overlay, **a GPX map needs a network connection to
show anything underneath the track**.

## Error messages

| What you see    | What it means                                              |
| --------------- | ---------------------------------------------------------- |
| Not a PDF       | The file is not a `.pdf` or `.gpx` Mapvald can read        |
| File too big    | The file exceeds what this device can process              |
| Render failed   | The PDF opened but the page could not be rasterised        |
| No georeference | No geographic data found — align it manually instead       |
| No track in GPX | The `.gpx` parsed but contains no usable track points      |
| Storage full    | The browser refused the write — free space or remove a map |
| Save failed     | The write to device storage failed for another reason      |

## Managing imported maps

- **Rename** a map to something you will recognise in the field.
- **Activate** a map to make it the current overlay.
- **Delete** a map to reclaim device storage. This is permanent — there is no
  copy anywhere else, so keep the original file if you may need it again.

## See also

- [[Using the Map]] · [[GPX Tracks]] · [[Map Storage]]
- [[GeoPDF Parsing]] for the developer view
