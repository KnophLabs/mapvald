# Getting Started

Mapvald turns a georeferenced PDF into a live, offline-capable map with your GPS
position on it. This page takes you from nothing to a working map in the field.

## 1. Open or install the app

Mapvald runs at **[mapvald.com](https://mapvald.com)** in any modern browser —
no account, no sign-up, nothing to pay. Mapvald is open source and every feature
is available to everyone.

It is also an **installable PWA**. On a phone, use your browser's _Add to Home
Screen_ / _Install app_ option (Mapvald also shows an install prompt when the
browser offers one). Installing matters in the field: it gives you a full-screen
app and makes the offline behaviour much more predictable.

## 2. Add your first map

Open the app and choose a file. Mapvald accepts:

- **GeoPDF** (`.pdf`) — a PDF carrying geographic reference data
- **GPX** (`.gpx`) — a track or route, rendered over an online basemap

Mapvald reads the PDF's georeference, renders it to images, and stores the
result in your browser. See [[Uploading Maps]] for what happens when a PDF has
no georeference, and for the size limits.

## 3. Use it

Activate a map and it becomes the overlay on the Leaflet base map. Turn on GPS
to see where you are on it. See [[Using the Map]] for opacity, multiple
overlays, and following your position.

## 4. Go offline

**Maps live on your device**, in IndexedDB — not on a server. Once a map is
imported, it renders with no network at all. That is the whole point: load your
maps at home, then use them where there is no signal.

Two caveats worth knowing before you leave:

- **Install the app** (step 1) and open it once while online, so the app shell
  itself is cached.
- **A GPX-only map draws over an online basemap.** The track is local, but the
  map tiles underneath it are not. A GeoPDF overlay does not have this problem.

## 5. Keep your originals

Your maps exist only in this browser on this device — Mapvald never uploads
them, so there is no copy anywhere else. Keep the original PDF and GPX files so
you can re-import them on a new phone or after clearing the browser.

> **Clearing your browser data deletes your maps.** This is the single most
> common way to lose a map.

## Where to next

- [[Uploading Maps]] — georeference detection, manual alignment, error messages
- [[Using the Map]] — overlays, opacity, GPS
- [[GPX Tracks]] — record a track while you walk
- [[FAQ]] — short answers to the common questions
