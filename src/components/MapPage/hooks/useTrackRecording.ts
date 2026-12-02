import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { downloadGpx, positionToGpxPoint, type GpxPoint } from "@/lib/gpx";
import { type UseGpsPositionResult } from "@/hooks/useGpsPosition";

interface UseTrackRecordingOptions {
  gps: UseGpsPositionResult;
  /* Names the exported file after the map being walked. */
  activeMapName: string | undefined;
}

interface UseTrackRecording {
  recording: boolean;
  /* Lat/lon only, for drawing the trail. The full points, with timestamps, stay
   * in a ref — see below. */
  trackPoints: Array<{ lat: number; lon: number }>;
  /* Starts recording, or stops and exports. */
  toggle: () => void;
}

/* GPX track recording: collect fixes while the user walks, then export.
 *
 * The points live in a ref rather than in state because the GPS effect appends
 * to them on every fix. Through state, each append would close over a stale
 * array and drop points whenever two fixes landed in the same render. The lat/lon
 * mirror in state is what the map redraws from. */
export const useTrackRecording = ({
  gps,
  activeMapName,
}: UseTrackRecordingOptions): UseTrackRecording => {
  const { t } = useTranslation();

  const [recording, setRecording] = useState<boolean>(false);
  const trackRef = useRef<GpxPoint[]>([]);
  const [trackPoints, setTrackPoints] = useState<Array<{ lat: number; lon: number }>>([]);

  useEffect(() => {
    if (!recording || !gps.position) return;
    const point = positionToGpxPoint(gps.position);
    const last = trackRef.current[trackRef.current.length - 1];
    /* The browser re-emits the same fix while standing still; without this the
     * track fills with duplicate timestamps and the exported file is noise. */
    if (last && last.time === point.time) return;
    trackRef.current = [...trackRef.current, point];
    setTrackPoints(trackRef.current.map((p) => ({ lat: p.lat, lon: p.lon })));
  }, [gps.position, recording]);

  const toggle = (): void => {
    if (!recording) {
      /* Recording without GPS would produce an empty file and look broken only
       * at the end, after the walk. */
      if (!gps.enabled) {
        toast.error(t("trackNeedsGps"));
        return;
      }
      trackRef.current = [];
      setTrackPoints([]);
      setRecording(true);
      return;
    }

    setRecording(false);
    const points = trackRef.current;
    /* A single fix is a dot, not a track, and most GPX readers reject it. */
    if (points.length < 2) {
      toast.error(t("toastNoTrackPoints"));
      return;
    }
    const name = `${activeMapName ?? t("gpxTrackName")}-${new Date().toISOString().slice(0, 10)}`;
    downloadGpx(name, points);
  };

  return { recording, trackPoints, toggle };
};
