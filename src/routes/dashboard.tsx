import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { pageSeo } from "../lib/seo";
import { DashboardSkeleton } from "../components/skeletons/PageSkeletons";
import { useEffect, useMemo, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { AppShell } from "../components/AppShell";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { UploadMapDialog } from "../components/UploadMapDialog";
import { ManualAlignDialog } from "../components/ManualAlignDialog";
import { ResponsiveDialog } from "../components/ResponsiveDialog";
import { ClientOnly } from "../components/ClientOnly";
import { useConfirm } from "../components/ConfirmDialog";
import { toast } from "sonner";
import { deleteMap, listMaps, renameMap, setActiveMapId } from "../lib/mapStore";
import { newMapId, saveMap } from "../lib/mapStore";
import { logger } from "../lib/logger";
import { classifyUploadError } from "../lib/uploadErrors";
import type { ParsedGeoPdf, StoredMap } from "../types/GeoPdf.types";
import { retileBounds } from "../lib/tileGrid";
import { MapPin, HardDrive } from "lucide-react";
import { Skeleton } from "../components/ui/skeleton";
import { MapCard, LibraryEmptyState } from "../components/LibraryPage";
import "../lib/i18n";

const DashboardInner = (): ReactElement => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [maps, setMaps] = useState<StoredMap[] | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [renameSubmitting, setRenameSubmitting] = useState<boolean>(false);
  const [uploadOpen, setUploadOpen] = useState<boolean>(false);
  const [pendingAlign, setPendingAlign] = useState<{
    parsed: ParsedGeoPdf;
    fileName: string;
    fileSizeBytes: number;
  } | null>(null);

  const refresh = async (): Promise<void> => setMaps(await listMaps());

  useEffect(() => {
    void refresh();
  }, []);

  const totalBytes = useMemo(
    () => (maps ?? []).reduce((sum, m) => sum + m.fileSizeBytes, 0),
    [maps],
  );

  const activate = async (id: string): Promise<void> => {
    setActivatingId(id);
    await setActiveMapId(id);
    void navigate({ to: "/app" });
  };

  const submitRename = async (): Promise<void> => {
    if (!renaming) return;
    setRenameSubmitting(true);
    await renameMap(renaming.id, renaming.name.trim() || t("untitledMap"));
    setRenameSubmitting(false);
    setRenaming(null);
    await refresh();
  };

  const handleDelete = async (id: string): Promise<void> => {
    const ok = await confirm({
      title: t("deleteConfirm"),
      description: t("deleteConfirmDescription"),
      confirmLabel: t("actions.delete"),
      cancelLabel: t("actions.cancel"),
      destructive: true,
    });
    if (!ok) return;
    await deleteMap(id);
    await refresh();
  };

  const tryUpload = (): void => {
    setUploadOpen(true);
  };

  const persistMap = async (
    source: Pick<ParsedGeoPdf, "blob" | "tiles" | "thumbnail">,
    bounds: ParsedGeoPdf["bounds"],
    fileName: string,
    fileSizeBytes: number,
  ): Promise<void> => {
    const stored: StoredMap = {
      id: newMapId(),
      name: fileName || t("untitledMap"),
      blob: source.blob,
      /* Recompute per-tile bounds from the final extent — required after manual
       * alignment, where the tiles were rendered against a placeholder extent. */
      tiles: source.tiles ? retileBounds(source.tiles, bounds) : undefined,
      thumbnail: source.thumbnail,
      bounds,
      fileSizeBytes,
      createdAt: Date.now(),
    };
    try {
      await saveMap(stored);
    } catch (e) {
      logger.error("Failed to save map to device", e);
      /* Most often the device is out of storage — say so, rather than failing
       * silently or showing a generic error. */
      toast.error(classifyUploadError(e) === "storage_full" ? t("storageFull") : t("saveFailed"));
      return;
    }
    await setActiveMapId(stored.id);
    await refresh();
    toast.success(t("ready"));
  };

  const onUploaded = async (
    parsed: ParsedGeoPdf,
    fileName: string,
    fileSizeBytes: number,
  ): Promise<void> => {
    if (!parsed.hasGeoref) {
      setPendingAlign({ parsed, fileName, fileSizeBytes });
      return;
    }
    await persistMap(parsed, parsed.bounds, fileName, fileSizeBytes);
  };

  if (maps === null) {
    return (
      <div className="mx-auto w-full max-w-6xl p-6" aria-busy="true">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="mt-3 h-4 w-40" />
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border bg-card p-3">
              <Skeleton className="aspect-[4/3] w-full rounded-lg" />
              <Skeleton className="mt-3 h-4 w-3/4" />
              <Skeleton className="mt-2 h-3 w-1/4" />
              <Skeleton className="mt-3 h-8 w-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl p-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            <HardDrive className="mr-1 inline h-3.5 w-3.5" />
            {(totalBytes / (1024 * 1024)).toFixed(1)} MB — {t("storedOnDevice")}
          </p>
        </div>
        <Button onClick={tryUpload} data-testid="dashboard-upload">
          <MapPin className="mr-2 h-4 w-4" />
          {t("upload")}
        </Button>
      </div>

      {maps.length === 0 ? (
        <LibraryEmptyState onUpload={tryUpload} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {maps.map((m) => (
            <MapCard
              key={m.id}
              map={m}
              activating={activatingId === m.id}
              otherActivating={activatingId !== null && activatingId !== m.id}
              onActivate={(): void => void activate(m.id)}
              onRename={(): void => setRenaming({ id: m.id, name: m.name })}
              onDelete={(): void => void handleDelete(m.id)}
            />
          ))}
        </div>
      )}

      <ResponsiveDialog
        open={renaming !== null}
        onOpenChange={(o: boolean): void => {
          if (!o && !renameSubmitting) setRenaming(null);
        }}
        title={t("renameTitle")}
        footer={
          <>
            <Button
              variant="outline"
              onClick={(): void => setRenaming(null)}
              disabled={renameSubmitting}
            >
              {t("actions.cancel")}
            </Button>
            <Button
              onClick={(): void => void submitRename()}
              loading={renameSubmitting}
              data-testid="rename-save"
            >
              {t("actions.save")}
            </Button>
          </>
        }
      >
        <Input
          value={renaming?.name ?? ""}
          onChange={(e): void =>
            setRenaming(renaming ? { ...renaming, name: e.target.value } : null)
          }
          autoFocus
          data-testid="rename-input"
        />
      </ResponsiveDialog>

      <UploadMapDialog open={uploadOpen} onOpenChange={setUploadOpen} onUploaded={onUploaded} />

      <ManualAlignDialog
        open={pendingAlign !== null}
        onOpenChange={(o): void => {
          if (!o) setPendingAlign(null);
        }}
        parsed={pendingAlign?.parsed ?? null}
        fileName={pendingAlign?.fileName ?? ""}
        initialCenter={null}
        onConfirm={(bounds): void => {
          if (!pendingAlign) return;
          const { parsed, fileName, fileSizeBytes } = pendingAlign;
          void persistMap(parsed, bounds, fileName, fileSizeBytes);
          setPendingAlign(null);
        }}
      />
    </div>
  );
};

const DashboardPage = (): ReactElement => (
  <AppShell>
    <ClientOnly fallback={<div className="p-8 text-sm text-muted-foreground">Loading…</div>}>
      <DashboardInner />
    </ClientOnly>
  </AppShell>
);

export const Route = createFileRoute("/dashboard")({
  head: () =>
    pageSeo({
      title: "Your maps — Mapvald",
      description: "Your imported maps, stored on this device.",
      path: "/dashboard",
      noindex: true,
    }),
  component: DashboardPage,
  pendingComponent: DashboardSkeleton,
});
