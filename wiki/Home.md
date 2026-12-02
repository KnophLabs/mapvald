# Welcome to the Mapvald Wiki 🗺️

**Mapvald is a georeferenced-PDF map viewer for the field.** Upload a GeoPDF — a
nautical chart, a trail map, a hunting-ground map — and Mapvald extracts its
geographic bounds and overlays it on an interactive Leaflet map with your live
GPS position. Stack several maps, record your track as GPX, and keep working
once you are off-grid.

**Mapvald is open source ([MIT](https://github.com/KnophLabs/mapvald/blob/development/LICENSE))
and local-only.** There are no accounts and nothing to sign up for: your maps
are parsed and stored in your own browser and never leave your device. Every
feature is available to everyone.

> This wiki is published automatically from the [`wiki/`](https://github.com/KnophLabs/mapvald/tree/development/wiki) folder in the main repository. **Edit the markdown there, not these pages directly** — see [[Wiki Publishing]].

---

## 📖 User Guide

New to Mapvald? Start here.

| Page                    | What it covers                                                  |
| ----------------------- | --------------------------------------------------------------- |
| [[Getting Started]]     | Install the app, upload your first map, go offline              |
| [[Uploading Maps]]      | GeoPDF import, georeference detection, manual alignment, errors |
| [[Using the Map]]       | Overlays, opacity, GPS follow, multiple maps                    |
| [[GPX Tracks]]          | Recording a track and importing an existing `.gpx`              |
| [[Privacy and Cookies]] | What is stored, the consent banner, analytics                   |
| [[FAQ]]                 | Frequently asked questions                                      |

## 🛠 Developer Guide

Contributing to Mapvald? Start here.

| Page                        | What it covers                                                       |
| --------------------------- | -------------------------------------------------------------------- |
| [[Contributing]]            | Fork, branch, commit convention, Definition of Done, MIT license     |
| [[Developer Setup]]         | Local environment, port, commands, deploying your own copy           |
| [[Architecture]]            | Tech stack, the no-backend model, the map pipeline, PWA              |
| [[Coding Standards]]        | The non-negotiables and where they are enforced                      |
| [[Routing and Data Access]] | File-based routing, the app shell, the map page, Workers constraints |
| [[Map Storage]]             | IndexedDB, the `StoredMap` shape, the tiled-map layout               |
| [[GeoPDF Parsing]]          | `pdfjs-dist`, `proj4`, Mercator maths, tiling and the upload budget  |
| [[Internationalization]]    | i18next, SSR locale resolution, adding a key                         |
| [[Theming]]                 | Light and dark, the pre-paint script, tokens                         |
| [[SEO and Social]]          | The social-share card, meta tags, sitemap and structured data        |
| [[Testing]]                 | Component and e2e tiers                                              |
| [[CI and Releases]]         | The workflows and the release train                                  |
| [[Wiki Publishing]]         | How this wiki is generated, and the standing docs rule               |

---

## Where things live

```text
src/
├── routes/          file-based routes (TanStack Start); __root.tsx is the shell
├── components/      feature components; ui/ is shadcn output (do not hand-edit)
├── hooks/           GPS, theme, PWA install, consent
├── lib/             map storage, GeoPDF/GPX parsing, tiling, i18n, logger
├── locales/         en.json / nb.json
└── types/           shared domain types and enums

tests/
├── e2e/             Playwright specs + page objects
└── maps/            GeoPDF / GPX fixtures

wiki/                this documentation (auto-published)
```
