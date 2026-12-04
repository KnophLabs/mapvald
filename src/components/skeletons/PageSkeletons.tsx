import type { ReactElement } from "react";
import { Skeleton } from "../ui/skeleton";

/* Per-page skeletons. Each mirrors the actual page layout so the transition
 * from skeleton → real content doesn't visibly jump. */

/* Mirrors the real bar, which is a wordmark and one Menu button at every width.
 * It used to draw three nav blocks from `md` up — that was right when the bar
 * carried inline links, and became a lie the moment the tray took over. A
 * skeleton that does not match the layout it precedes is worse than none: the
 * page visibly rearranges itself as it resolves. */
const ShellHeader = (): ReactElement => (
  <header className="border-b border-border">
    <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-6">
      <div className="flex items-center gap-2">
        <Skeleton className="h-8 w-8 rounded-md" />
        <Skeleton className="h-5 w-24" />
      </div>
      <Skeleton className="h-8 w-24 rounded-md" />
    </div>
  </header>
);

/* The marketing bar is the wordmark alone — the language control moved to the
 * footer's Colophon, so there is nothing on the right to stand in for. */
const MarketingHeader = (): ReactElement => (
  <header className="mx-auto flex max-w-6xl items-center px-5 py-4 sm:px-6 sm:py-5">
    <div className="flex items-center gap-2">
      <Skeleton className="h-8 w-8 rounded-md sm:h-9 sm:w-9" />
      <Skeleton className="h-6 w-24" />
    </div>
  </header>
);

export const DashboardSkeleton = (): ReactElement => (
  <div className="min-h-screen bg-background" aria-busy="true" aria-live="polite">
    <ShellHeader />
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="mt-2 h-4 w-72" />
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Skeleton className="h-10 w-full max-w-sm" />
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-border bg-card p-4">
            <Skeleton className="aspect-[4/3] w-full rounded-lg" />
            <Skeleton className="mt-3 h-4 w-3/4" />
            <Skeleton className="mt-2 h-3 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

/* Just the map area — no header, no viewport height. For use INSIDE an AppShell
 * that has already drawn the header and sized the page, where it fills whatever
 * box it is given.
 *
 * Split out because AppMapSkeleton is mounted two different ways and one of them
 * was wrong: as a route pendingComponent it stands alone and needs its own header
 * plus h-dvh, but app.tsx also renders it as a ClientOnly fallback inside the
 * shell, where that made it a second header tall and the shell's overflow-hidden
 * clipped the bottom off. */
export const MapAreaSkeleton = (): ReactElement => (
  <div
    id="MapAreaSkeleton"
    data-testid="map-area-skeleton"
    className="relative h-full w-full overflow-hidden bg-background"
    aria-busy="true"
    aria-live="polite"
  >
    <Skeleton className="absolute inset-0 rounded-none" />
    {/* The tool rail: one rounded card of 40px squares against the right edge,
        not three separate circles. Matching its silhouette is the whole job of
        this placeholder — the previous shape belonged to the button stack the
        rail replaced, so the chrome visibly rearranged itself on load. */}
    <div className="absolute top-3 right-3 flex flex-col items-center gap-1 rounded-2xl border border-border bg-card/95 p-1.5 sm:top-4 sm:right-4">
      <Skeleton className="h-10 w-10 rounded-md" />
      <Skeleton className="h-10 w-10 rounded-md" />
      <Skeleton className="h-10 w-10 rounded-md" />
      <Skeleton className="h-10 w-10 rounded-md" />
    </div>
    {/* The opacity panel — bottom-LEFT, in one column with the map-name chip
        above it, and stopping short of the rail. Mirrors MapOpacityPanel,
        including the --consent-inset term: without it the placeholder sits
        behind the cookie banner and then jumps when the real panel mounts,
        which is the reflow a skeleton exists to prevent. */}
    <div
      id="MapOpacityPanelSkeleton"
      className="absolute bottom-[calc(0.75rem+var(--consent-inset,0px))] left-3 w-[min(420px,calc(100%-5.25rem))] sm:bottom-[calc(1rem+var(--consent-inset,0px))] sm:left-4 sm:w-[min(420px,calc(100%-5.75rem))]"
    >
      <Skeleton className="h-16 w-full rounded-2xl" />
    </div>
    {/* The map-name chip, directly above it — same lift, mirroring
        MapInfoStack. */}
    <div
      id="MapInfoStackSkeleton"
      className="absolute bottom-[calc(5.25rem+var(--consent-inset,0px))] left-3 sm:bottom-[calc(5.75rem+var(--consent-inset,0px))] sm:left-4"
    >
      <Skeleton className="h-7 w-40 rounded-full" />
    </div>
  </div>
);

/* Standalone map page placeholder — its own header, sized to the viewport. Only
 * correct when nothing else has drawn the shell, i.e. the route pendingComponent.
 * Inside an AppShell use MapAreaSkeleton instead.
 *
 * h-dvh to match AppShell — see the note there. h-screen (100vh) is the mobile
 * LARGE viewport, so the skeleton would be taller than the visible area and jump
 * as the real shell swaps in. */
export const AppMapSkeleton = (): ReactElement => (
  <div
    id="AppMapSkeleton"
    data-testid="app-map-skeleton"
    className="flex h-dvh flex-col bg-background"
    aria-busy="true"
    aria-live="polite"
  >
    <ShellHeader />
    <div className="relative flex-1 overflow-hidden">
      <MapAreaSkeleton />
    </div>
  </div>
);

export const SettingsSkeleton = (): ReactElement => (
  <div className="min-h-screen bg-background" aria-busy="true" aria-live="polite">
    <ShellHeader />
    <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-6">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="mt-2 h-4 w-64" />
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="mt-8 rounded-2xl border border-border bg-card p-6">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-2 h-4 w-3/4" />
          <div className="mt-5 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const LandingSkeleton = (): ReactElement => (
  <div className="min-h-screen bg-background" aria-busy="true" aria-live="polite">
    <MarketingHeader />
    <section className="mx-auto max-w-6xl px-5 py-16 text-center sm:px-6 sm:py-24">
      <Skeleton className="mx-auto h-12 w-3/4 max-w-2xl" />
      <Skeleton className="mx-auto mt-4 h-12 w-2/3 max-w-xl" />
      <Skeleton className="mx-auto mt-6 h-4 w-96 max-w-full" />
      <Skeleton className="mx-auto mt-2 h-4 w-80 max-w-full" />
      <div className="mt-8 flex justify-center gap-3">
        <Skeleton className="h-11 w-32" />
        <Skeleton className="h-11 w-32" />
      </div>
      <Skeleton className="mx-auto mt-12 aspect-video w-full max-w-4xl rounded-2xl" />
    </section>
    <section className="mx-auto max-w-6xl px-5 py-12 sm:px-6">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-border bg-card p-6">
            <Skeleton className="h-10 w-10 rounded-lg" />
            <Skeleton className="mt-4 h-5 w-32" />
            <Skeleton className="mt-2 h-4 w-full" />
            <Skeleton className="mt-1 h-4 w-3/4" />
          </div>
        ))}
      </div>
    </section>
    {/* Mirrors CompanionSection: heading and intro, then one card with text
        beside (desktop) or above (phone) a cropped phone screenshot. */}
    <section className="mx-auto max-w-6xl px-5 py-12 sm:px-6">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-3 h-4 w-full max-w-md" />
      <div className="mt-6 grid max-w-4xl overflow-hidden rounded-2xl border border-border bg-card sm:mt-8 md:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="p-5 sm:p-7">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <Skeleton className="h-6 w-36" />
          </div>
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-1.5 h-4 w-2/3" />
          <div className="mt-5 space-y-2.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-4 w-56" />
            ))}
          </div>
          <Skeleton className="mt-6 h-4 w-28" />
        </div>
        <div className="flex items-end justify-center border-t border-border bg-[var(--map-canvas)] px-6 pt-8 sm:pt-10 md:border-l md:border-t-0">
          <Skeleton className="h-[300px] w-[220px] rounded-b-none rounded-t-[2rem] sm:h-[340px] sm:w-[240px]" />
        </div>
      </div>
    </section>
  </div>
);

export const ArticleSkeleton = (): ReactElement => (
  <div className="min-h-screen bg-background" aria-busy="true" aria-live="polite">
    <MarketingHeader />
    <article className="mx-auto max-w-3xl px-5 py-12 sm:px-6 sm:py-16">
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="mt-3 h-4 w-32" />
      <div className="mt-10 space-y-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <Skeleton key={i} className={i % 4 === 3 ? "h-4 w-2/3" : "h-4 w-full"} />
        ))}
      </div>
      <Skeleton className="mt-8 h-6 w-48" />
      <div className="mt-4 space-y-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className={i % 3 === 2 ? "h-4 w-1/2" : "h-4 w-full"} />
        ))}
      </div>
    </article>
  </div>
);
