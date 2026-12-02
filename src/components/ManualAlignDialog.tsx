import { useEffect, useRef, useState, type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import type {
  Map as LeafletMap,
  ImageOverlay,
  Marker as LeafletMarker,
  LatLngBoundsExpression,
} from "leaflet";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Slider } from "./ui/slider";
import type { GeoBounds, ParsedGeoPdf } from "../types/GeoPdf.types";

interface ManualAlignDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  parsed: ParsedGeoPdf | null;
  fileName: string;
  onConfirm: (bounds: GeoBounds) => void;
  initialCenter?: { lat: number; lon: number } | null;
}

const normalizeBounds = (a: GeoBounds): GeoBounds => ({
  north: Math.max(a.north, a.south),
  south: Math.min(a.north, a.south),
  east: Math.max(a.east, a.west),
  west: Math.min(a.east, a.west),
});

export const ManualAlignDialog = ({
  open,
  onOpenChange,
  parsed,
  fileName,
  onConfirm,
  initialCenter,
}: ManualAlignDialogProps): ReactElement => {
  const { t } = useTranslation();
  /* The map lives inside a Radix dialog portal that mounts a tick after `open`
   * flips. A callback ref (state) drives init off the node actually attaching,
   * rather than an effect keyed on `open` that can fire before the portal's
   * <div> is in the DOM (which left the map uninitialised). */
  const [mapNode, setMapNode] = useState<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const overlayRef = useRef<ImageOverlay | null>(null);
  const nwMarkerRef = useRef<LeafletMarker | null>(null);
  const seMarkerRef = useRef<LeafletMarker | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const boundsRef = useRef<GeoBounds | null>(null);

  const [opacity, setOpacity] = useState<number>(0.6);
  /* Init reads the current opacity through a ref so the slider isn't a build
   * dependency — see the init effect below. Live updates go through the
   * dedicated opacity effect, which keeps this ref in sync. */
  const opacityRef = useRef<number>(0.6);
  /* True once the map + overlay + drag handles are built and boundsRef is
   * populated. The Save button stays disabled until then, so a click can't
   * no-op against a null boundsRef (which is what happens if you save before
   * Leaflet finishes loading). */
  const [ready, setReady] = useState<boolean>(false);

  /* (Re)build the map once the dialog is open with a parsed PDF and the map
   * container node has mounted. */
  useEffect(() => {
    if (!open || !parsed || !mapNode) return;
    let cancelled = false;
    setReady(false);

    void (async (): Promise<void> => {
      const L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
      if (cancelled) return;

      /* Build object URL once per open. Tiled PDFs have no single `blob`, so use
       * the thumbnail as the align preview — one image is all the dialog needs. */
      const url = URL.createObjectURL(parsed.blob ?? parsed.thumbnail);
      objectUrlRef.current = url;

      const map = L.map(mapNode, {
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      const center: [number, number] = initialCenter
        ? [initialCenter.lat, initialCenter.lon]
        : [60.0, 9.0];
      map.setView(center, initialCenter ? 13 : 5);

      /* Choose an initial overlay span that fits ~60% of the visible map,
       * preserving the PDF's aspect ratio. */
      const mapSize = map.getSize();
      const aspect = parsed.widthPx / Math.max(parsed.heightPx, 1);
      const targetPxW = mapSize.x * 0.6;
      const targetPxH = targetPxW / aspect;
      const centerPt = map.latLngToContainerPoint(map.getCenter());
      const nwPt = L.point(centerPt.x - targetPxW / 2, centerPt.y - targetPxH / 2);
      const sePt = L.point(centerPt.x + targetPxW / 2, centerPt.y + targetPxH / 2);
      const nwLL = map.containerPointToLatLng(nwPt);
      const seLL = map.containerPointToLatLng(sePt);

      const initialBounds: GeoBounds = normalizeBounds({
        north: nwLL.lat,
        west: nwLL.lng,
        south: seLL.lat,
        east: seLL.lng,
      });
      boundsRef.current = initialBounds;

      const leafletBounds = (b: GeoBounds): LatLngBoundsExpression => [
        [b.south, b.west],
        [b.north, b.east],
      ];

      const overlay = L.imageOverlay(url, leafletBounds(initialBounds), {
        opacity: opacityRef.current,
        interactive: false,
      }).addTo(map);
      overlayRef.current = overlay;

      const handleIcon = (label: string): L.DivIcon =>
        L.divIcon({
          className: "",
          html: `<div class="mapvald-align-handle" aria-label="${label}">${label}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

      const nw = L.marker([initialBounds.north, initialBounds.west], {
        draggable: true,
        icon: handleIcon("NW"),
        zIndexOffset: 1000,
      }).addTo(map);
      const se = L.marker([initialBounds.south, initialBounds.east], {
        draggable: true,
        icon: handleIcon("SE"),
        zIndexOffset: 1000,
      }).addTo(map);
      nwMarkerRef.current = nw;
      seMarkerRef.current = se;

      const updateFromHandles = (): void => {
        const a = nw.getLatLng();
        const b = se.getLatLng();
        const next = normalizeBounds({
          north: a.lat,
          west: a.lng,
          south: b.lat,
          east: b.lng,
        });
        boundsRef.current = next;
        overlay.setBounds(L.latLngBounds([next.south, next.west], [next.north, next.east]));
      };

      nw.on("drag", updateFromHandles);
      se.on("drag", updateFromHandles);

      mapRef.current = map;
      if (!cancelled) setReady(true);

      /* Leaflet sometimes needs a kick when mounted inside a dialog
       * that animates in. */
      setTimeout(() => map.invalidateSize(), 200);
    })();

    return (): void => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      overlayRef.current = null;
      nwMarkerRef.current = null;
      seMarkerRef.current = null;
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      boundsRef.current = null;
      setReady(false);
    };
    /* `opacity` is intentionally NOT a dependency: this effect's cleanup tears
     * down the whole map, so keying it on the slider would rebuild the map (and
     * reset the user's drag-adjusted bounds) on every tick. Live opacity is
     * handled by the dedicated effect below; init reads opacityRef instead. */
  }, [open, parsed, initialCenter, mapNode]);

  /* Live opacity changes — also keeps opacityRef current for the next init. */
  useEffect(() => {
    opacityRef.current = opacity;
    overlayRef.current?.setOpacity(opacity);
  }, [opacity]);

  /* Recenter the overlay on the visible map (handy after panning far away). */
  const recenter = (): void => {
    const map = mapRef.current;
    const nw = nwMarkerRef.current;
    const se = seMarkerRef.current;
    if (!map || !nw || !se || !parsed) return;
    const mapSize = map.getSize();
    const aspect = parsed.widthPx / Math.max(parsed.heightPx, 1);
    const targetPxW = mapSize.x * 0.6;
    const targetPxH = targetPxW / aspect;
    const centerPt = map.latLngToContainerPoint(map.getCenter());
    const nwLL = map.containerPointToLatLng([
      centerPt.x - targetPxW / 2,
      centerPt.y - targetPxH / 2,
    ]);
    const seLL = map.containerPointToLatLng([
      centerPt.x + targetPxW / 2,
      centerPt.y + targetPxH / 2,
    ]);
    nw.setLatLng(nwLL);
    se.setLatLng(seLL);
    nw.fire("drag");
  };

  const handleConfirm = (): void => {
    const b = boundsRef.current;
    if (!b) return;
    onConfirm(normalizeBounds(b));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        id="ManualAlignDialog"
        /* dvh (not vh) so the sheet respects the phone's ACTUAL visible height with
         * the address bar showing; overflow-hidden + a flex column keeps the header
         * and footer pinned in view while the map flexes to fill the middle — so the
         * footer controls can never be pushed off-screen / under the browser chrome. */
        className="sm:max-w-3xl max-h-[90dvh] sm:max-h-[90vh] overflow-hidden flex flex-col gap-3 sm:gap-4 p-0 sm:p-6"
      >
        <DialogHeader className="px-4 pt-4 sm:p-0 shrink-0">
          <DialogTitle className="font-display">{t("alignTitle")}</DialogTitle>
          <DialogDescription>
            {t("alignDescription")}
            {fileName ? ` — ${fileName}` : ""}
          </DialogDescription>
        </DialogHeader>

        <div
          ref={setMapNode}
          id="ManualAlignMap"
          /* The flexible middle: fills leftover space on mobile (min-h-0 lets it
           * shrink so the footer always fits); fixed height on desktop. */
          className="relative w-full flex-1 min-h-0 sm:flex-none sm:h-[60vh] sm:rounded-lg overflow-hidden border-y sm:border"
        />

        <div className="px-4 pb-4 sm:p-0 space-y-3 shrink-0">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
              <span>{t("opacity")}</span>
              <span>{Math.round(opacity * 100)}%</span>
            </div>
            <Slider
              value={[opacity * 100]}
              onValueChange={(v): void => setOpacity((v[0] ?? 60) / 100)}
              min={10}
              max={100}
              step={1}
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={recenter}>
              {t("alignRecenter")}
            </Button>
            <Button variant="outline" size="sm" onClick={(): void => onOpenChange(false)}>
              {t("actions.cancel")}
            </Button>
            <Button size="sm" onClick={handleConfirm} disabled={!ready} data-testid="align-save">
              {t("alignSave")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
