# Privacy and Cookies

The authoritative document is the [privacy policy](https://mapvald.com/privacy).
This page is the plain-language summary plus the developer-relevant detail.

## Your maps stay on your device

Imported maps are stored in your **browser's IndexedDB**. Importing a PDF does
not upload it — the parsing happens locally in your browser.

**A map never leaves your device.** Mapvald has no backend, no accounts and no
server-side storage, so there is nothing about you or your maps held anywhere
but your own browser.

## What does go over the network

- **The app itself** — pages and static assets from the Mapvald server.
- **OpenStreetMap base tiles** — the background map underneath your overlay is
  loaded from OpenStreetMap's tile servers, which see the tile requests (and so
  roughly which area you are viewing), as with any map website.
- **Google Analytics** — only if you press Accept on the cookie banner, below.

## The cookie banner

Mapvald shows a cookie-consent banner on first visit, with **equal-weight
Accept and Reject buttons** — refusing is exactly as easy as accepting.

**Nothing analytics-related runs until you press Accept.** Google Analytics is
not loaded, sets no cookie and sends no request until consent is granted. This
is a strict opt-in: rejecting means no contact with Google at all, not a
"cookieless ping".

**Withdrawing consent takes the tag back off the page.** Measurement stops, the
analytics cookies are deleted, and the Google Analytics `<script>` is removed
from the page along with the `gtag` function it defined — so if you reject and
then look in your browser's developer tools, there is nothing of Google's left
to find. Your page is not reloaded to do it; the change takes effect where you
stand.

Advertising is denied explicitly rather than merely left unset: Mapvald tells
Google, on every load, that ad storage, ad personalisation and ad user data are
all off. There is no advertising anywhere in Mapvald.

## Changing your mind

Use the **Cookie settings** link (next to the Colophon, in the site footer and in
the app's menu tray) to reopen the banner and change your choice at any time.

## Where the choice is stored

Your consent decision is kept in your browser's local storage, not in a cookie
and not on a server. If storage is blocked — private browsing, for example —
the choice is honoured for the current session instead.

## Analytics

When (and only when) you accept, Mapvald loads Google Analytics 4 to understand
aggregate usage: which pages are visited, roughly where from, on what kind of
device. It is not used to identify you personally.

If no Analytics measurement ID is configured for a deployment
(`VITE_GA_MEASUREMENT_ID`), the entire analytics surface is inert — no banner, no
"Cookie settings" link, no tracking — **and the analytics sections of the privacy
policy itself are hidden too**. A policy promising a banner and a Reject button
that the visitor cannot find anywhere would be worse than not mentioning
analytics at all. Preview deployments and self-hosted copies built without the
id are the realistic case; see [[Developer Setup]].

Changing your mind about consent from the **menu tray** closes the tray first.
That is required, not cosmetic: the tray is a Radix Sheet at `z-[2000]` while the
banner sits at `z-[1300]`, so reopening it from inside an open tray would put the
banner behind the overlay where it is neither visible nor clickable.

## Deleting everything

- **Maps** — delete them in the app, or clear browser data. That is
  everything: there is no account or server copy to delete as well.
- **Consent choice, theme and language** — clear site data in your browser.

## See also

- [[FAQ]] · [[Architecture]]
