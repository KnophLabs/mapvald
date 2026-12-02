# FAQ

## Do I need an account?

No — there are no accounts at all. Mapvald has nothing to sign up for or sign in
to, and every feature is free for everyone.

## Is Mapvald open source?

Yes, under the MIT license. The code is at
[github.com/KnophLabs/mapvald](https://github.com/KnophLabs/mapvald), and
**Settings → About** links to it. See [[Contributing]] if you want to help.

## Does it really work offline?

Yes, for GeoPDF maps. The map imagery is stored on your device and renders with
no network. The Leaflet base map _underneath_ the overlay is fetched online, so
off-grid you see your map and your GPS position over an empty background — which
is enough to navigate with.

A **GPX-only** map has no overlay imagery, so off-grid it shows just the track.

Install the app as a PWA and open it once online first, so the app shell itself
is cached.

## Where are my maps stored?

In your browser's IndexedDB, on the device that imported them. Never on a
server — Mapvald has no server-side storage at all, and your maps never leave
your device.

## I cleared my browser and my maps are gone. Can I get them back?

No. There is no copy anywhere else, so Mapvald cannot restore them. Keep the
original PDF and GPX files somewhere safe so you can re-import them. Clearing
browser data is the most common way people lose maps.

## Can I move my maps to another device?

Re-import the original files on the other device. Maps are stored per browser
and there is no sync between devices.

## My PDF says it has no georeference. Why?

The PDF does not carry the geographic data Mapvald needs. A plain
print-to-PDF usually loses it; export a _georeferenced_ PDF from your mapping
tool if you can. Otherwise, **align it manually** — see [[Uploading Maps]].

## My map is too big to upload.

Mapvald sizes each import to your device's memory and will render a large map at
lower resolution rather than crash. If it is rejected outright, **crop the map to
the area you actually need** before exporting.

## Why is my map slightly misaligned?

Check the source PDF's georeference first — drop the opacity to about half and
compare against the base map. If the PDF itself is off, re-align it manually.

## Can I show two maps at once?

Yes — stack extra overlays from the overlay picker. See [[Using the Map]].

## Can I record where I walked?

Yes. Turn GPS on, start recording, and stopping downloads a `.gpx` file. See
[[GPX Tracks]].

## Does Mapvald track me?

Not unless you press Accept on the cookie banner. It is a strict opt-in: reject
and nothing is sent to Google at all. See [[Privacy and Cookies]].

## What languages are supported?

English and Norwegian (Bokmål). Switch from the app menu.
