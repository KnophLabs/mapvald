import { createFileRoute } from "@tanstack/react-router";

import { pageSeo } from "../lib/seo";
import { AppShell } from "../components/AppShell";
import { MapPage } from "../components/MapPage";
import { AppMapSkeleton } from "../components/skeletons/PageSkeletons";
import "../lib/i18n";

/* The map route. Everything it used to hold — four slices of state and five
 * pieces of floating chrome — now lives in src/components/MapPage/, so this is
 * the route definition and nothing else. */
export const Route = createFileRoute("/app")({
  head: () =>
    pageSeo({
      title: "Map — Mapvald",
      description: "Open a GeoPDF overlay on a live map and see your GPS position on it.",
      path: "/app",
      noindex: true,
    }),
  component: () => (
    <AppShell compact>
      <MapPage />
    </AppShell>
  ),
  pendingComponent: AppMapSkeleton,
});
