# SEO and Social Sharing

Everything that decides how Mapvald looks in a search result or when someone
pastes a link into Slack, WhatsApp, X or LinkedIn.

## The single source of truth

[`src/lib/seo.ts`](https://github.com/KnophLabs/mapvald/blob/development/src/lib/seo.ts)
holds the origin, the social image, the public route list and the `pageSeo()`
helper. Everything else reads from it:

| Consumer                      | What it takes                          |
| ----------------------------- | -------------------------------------- |
| Every route's `head()`        | `pageSeo()`                            |
| `scripts/generate-sitemap.ts` | `PUBLIC_ROUTES`, `canonicalUrl()`      |
| `src/lib/seo.test.ts`         | all of it, and cross-checks the assets |

That indirection is the point. The app previously shipped with `og:image`
missing entirely and `twitter:card: summary` — the small thumbnail variant —
because every route hand-wrote its own tags and nothing checked them.

## Adding a page

```ts
export const Route = createFileRoute("/features")({
  head: () =>
    pageSeo({
      title: "Features — Mapvald",
      description: "Under ~160 characters; this is what shows in the result.",
      path: "/features",
      /* Optional: a shorter headline for social cards. */
      ogTitle: "Mapvald features",
    }),
  component: Features,
});
```

Then, if the page is public:

1. Add the path to `PUBLIC_ROUTES` in `src/lib/seo.ts`.
2. Run `npm run generate:sitemap`.
3. Commit the regenerated `public/sitemap.xml`.

The test suite fails if you do step 1 without steps 2–3, so the sitemap cannot
silently fall behind.

**App or transient pages** (`/app`, `/dashboard`, `/settings`) pass
`noindex: true` instead. That emits
`noindex, nofollow` and no canonical — a canonical pointing at a page crawlers
are told to ignore is a contradictory signal. Add the same path to
`public/robots.txt` under `Disallow:`; a test checks the two agree.

## What each page emits

`pageSeo()` — per page:

- `<title>`, `description`
- `robots` (`index, follow, max-image-preview:large`, or `noindex, nofollow`)
- `og:title`, `og:description`, `og:url`
- `twitter:title`, `twitter:description`
- `<link rel="canonical">`

`__root.tsx` — declared once, globally:

- `og:site_name`, `og:type`, `og:locale`
- `og:image` plus `og:image:width`, `og:image:height`, `og:image:alt`
- `twitter:card: summary_large_image`, `twitter:image`, `twitter:image:alt`

Only the landing page carries JSON-LD (`SoftwareApplication`), because it
describes the product; repeating it per page would just duplicate the entity.

## The social image

`public/og-image.png`, 1200×630 — the size every platform expects.

It is **generated, not designed**, in two steps:

```bash
npm run dev            # in another terminal — the capture drives the real app
npm run generate:social
```

which runs:

1. **`scripts/capture-app-shot.ts`** → `public/social/app-map.png`. Drives the
   actual application: uploads the committed Vestfjorden GeoPDF fixture through
   the normal upload flow, opens it in the viewer, waits for Leaflet's tiles, and
   photographs a portrait phone viewport at 2× density.
2. **`scripts/generate-og-image.ts`** → `public/og-image.png`. Renders an HTML
   card with the Playwright chromium that is already a dev dependency — brand,
   headline, honest feature pills, and that screenshot inside a phone frame.

Both outputs are **committed**, so a deploy never needs a browser.

The screenshot is a real capture rather than a mockup on purpose: the promo
cannot drift from what the app actually looks like, and if the upload flow
breaks, the generator fails instead of quietly reshipping a stale image.

The fixture is uploaded under a copied, human-readable file name — the map's
display name is derived from the file name, and
`2026-01-09_(U)_GeoPDF_Vestfjorden_Water_Map` is accurate for a test and ugly in
a promo shot.

**Re-run it after** changing the headline copy, the brand colours, or anything
that visibly changes the map screen.

## Verifying a change

Platforms cache aggressively, so check with the debuggers rather than by
pasting a link and hoping:

| Platform            | Tool                                           |
| ------------------- | ---------------------------------------------- |
| Facebook, WhatsApp  | <https://developers.facebook.com/tools/debug/> |
| LinkedIn            | <https://www.linkedin.com/post-inspector/>     |
| X                   | <https://cards-dev.twitter.com/validator>      |
| Google rich results | <https://search.google.com/test/rich-results>  |

Each has a "scrape again" button that busts its cache.

## Deliberate gaps

- **Metadata is English only, even when the page renders in Norwegian.** This is
  a known inconsistency, not a rounding error. The SSR genuinely serves Norwegian
  when asked:

  ```text
  Accept-Language: en   <html lang="en">  <title>Terms of Service — Mapvald</title>  og:locale=en
  Accept-Language: nb   <html lang="nb">  <title>Terms of Service — Mapvald</title>  og:locale=en
                        ^ body copy IS Norwegian
  ```

  So a Norwegian page declares itself Norwegian and carries English metadata, and
  Google does locale-adaptive crawling for sites that vary on `Accept-Language`.
  Fixing it means moving the strings into both locale files and reaching the
  request's i18n instance from `head()` — which receives
  `{ ssr, matches, match, params, loaderData }` and no router context, so it is a
  real change rather than a tweak. Tracked separately; do not fix it halfway,
  because deriving only `og:locale` from the request would leave a page
  advertising itself as Norwegian with an English title.

- **No `hreflang`.** One URL per page serves either language, so there are no
  per-locale URLs to point `hreflang` at. That needs locale-prefixed routes.
- **No per-page social images.** One card covers the site. Per-page cards only
  earn their keep once there is content worth distinguishing, e.g. a blog.

## See also

- [[CI and Releases]] · [[Architecture]] · [[Wiki Publishing]]
