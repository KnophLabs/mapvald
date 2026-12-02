# Using the Map

Once a map is imported it becomes an **overlay** on an interactive Leaflet base
map. This page covers what you can do with it.

## The tool rail

Every map action lives in the **tool rail**, the card of square buttons pinned to
the top-right of the map. They are grouped, with a hairline between each group:

| Group    | Actions                             |
| -------- | ----------------------------------- |
| Import   | Upload map                          |
| Position | GPS on/off, Center on me, Go to map |
| Overlay  | Hide/Show overlay, Add overlay      |
| Capture  | Record track                        |

The buttons carry no text — **hover one to see what it does**, or **press and
hold** on a touch screen. Holding does not trigger the action, so it is safe to
use a long press just to read a label you do not recognise. Actions that need a
map loaded do not appear until one is.

This replaced a column of labelled buttons that took roughly a third of a phone
screen. The rail gives that space back to the map.

## Light and dark

The map follows whichever theme you have chosen — the canvas behind an unloaded
area, the floating chrome and the recorded track line all switch with it. Your
own map is not recoloured: a chart is data, and tinting it would misrepresent
what it shows. Switch from **Menu → Preferences**, or in Settings. See
[[Theming]].

## Activating a map

Pick a map from your list and activate it. The active map is the one drawn over
the base map, fitted to its geographic bounds.

Only one map is active at a time — unless you add extra overlays (below).

## Opacity

The opacity slider fades the overlay against the base map underneath. This is
the fastest way to sanity-check that a map is aligned correctly: drop it to
about half and see whether coastlines, roads or contours line up.

You can also **hide/show** the overlay outright without deactivating it.

## GPS

Turn GPS on to put a live position marker on the map.

- **Centre on me** re-centres the view on your current position.
- If your browser blocks location access you will see a _GPS denied_ message —
  grant the permission in the browser's site settings and try again.
- _GPS unavailable_ means the device could not get a fix at all, which outdoors
  usually just means waiting a little longer.

GPS is a browser API; accuracy is the device's, not Mapvald's.

## Multiple overlays

You can stack more than one map. Add an overlay from the picker and it draws on
top of the active map; remove it again from the same control. Only maps that are
not already shown appear in the picker.

## Recording a track

Record your GPS trail while moving and export it as a `.gpx` file — see
[[GPX Tracks]].

## Offline behaviour

A GeoPDF overlay is stored on your device and renders with no network. The
Leaflet **base map underneath it** is fetched online, so off-grid you will see
your map overlay and your GPS position over an empty background. That is
expected and is enough to navigate with.

A GPX-only map has no overlay image, so off-grid it shows the track over an
empty background.

## See also

- [[Uploading Maps]] · [[GPX Tracks]] · [[FAQ]]
