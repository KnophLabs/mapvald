import type { ReactElement } from "react";
import { Skeleton } from "./ui/skeleton";

/**
 * Generic route-level loading placeholder used as the router's
 * defaultPendingComponent. Renders a neutral skeleton that mirrors a typical
 * content page (header + body grid) while a route's loader/code-split chunk
 * resolves. Kept intentionally generic so it works for every page.
 */
export const PageSkeleton = (): ReactElement => {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto w-full max-w-6xl px-6 py-10" aria-busy="true" aria-live="polite">
        <Skeleton className="h-9 w-2/3 max-w-md" />
        <Skeleton className="mt-3 h-4 w-1/2 max-w-xs" />

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
};
