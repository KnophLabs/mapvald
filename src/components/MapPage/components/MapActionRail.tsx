import { type ReactElement } from "react";
import { useTranslation } from "react-i18next";
import {
  Circle,
  Crosshair,
  Eye,
  EyeOff,
  Locate,
  MapPin,
  MapPinOff,
  Plus,
  Square,
  Upload,
} from "lucide-react";

import { MapToolRail, RailTone } from "@/components/MapToolRail";
import { GpsStatus, type UseGpsPositionResult } from "@/hooks/useGpsPosition";

interface MapActionRailProps {
  gps: UseGpsPositionResult;
  hasActiveMap: boolean;
  hasOverlays: boolean;
  overlayVisible: boolean;
  recording: boolean;
  onUpload: () => void;
  onToggleGps: () => void;
  onCenterOnMe: () => void;
  onFitOverlay: () => void;
  onToggleOverlayVisible: () => void;
  onAddOverlay: () => void;
  onToggleRecording: () => void;
}

/* Builds the map page's tool rail.
 *
 * Groups, in order: import · position · overlay · capture. Actions that need a
 * map loaded are filtered out rather than disabled — a permanently greyed button
 * teaches nothing, and MapToolRail drops the separator that would have preceded
 * an empty group. */
export const MapActionRail = ({
  gps,
  hasActiveMap,
  hasOverlays,
  overlayVisible,
  recording,
  onUpload,
  onToggleGps,
  onCenterOnMe,
  onFitOverlay,
  onToggleOverlayVisible,
  onAddOverlay,
  onToggleRecording,
}: MapActionRailProps): ReactElement => {
  const { t } = useTranslation();

  /* The status cases are the point: a denied permission or a missing sensor has
   * to say so, rather than reporting "GPS off" as though it were a choice. */
  const gpsLabel =
    gps.status === GpsStatus.Denied
      ? t("gpsDenied")
      : gps.status === GpsStatus.Unavailable
        ? t("gpsUnavailable")
        : gps.enabled
          ? t("gpsOn")
          : t("gpsOff");

  return (
    <MapToolRail
      groups={[
        [
          {
            id: "upload",
            Icon: Upload,
            label: t("upload"),
            hint: t("railHint.upload"),
            tone: RailTone.Primary,
            onClick: onUpload,
          },
        ],
        [
          {
            id: "gps",
            Icon: gps.enabled ? MapPin : MapPinOff,
            label: gpsLabel,
            hint: t("railHint.gps"),
            active: gps.enabled,
            disabled: gps.status === GpsStatus.Unavailable,
            onClick: onToggleGps,
          },
          {
            id: "center-on-me",
            Icon: Crosshair,
            label: t("centerOnMe"),
            hint: t("railHint.centerOnMe"),
            disabled: !gps.position,
            onClick: onCenterOnMe,
          },
          ...(hasActiveMap
            ? [
                {
                  id: "go-to-map",
                  Icon: Locate,
                  label: t("goToMap"),
                  hint: t("railHint.goToMap"),
                  onClick: onFitOverlay,
                },
              ]
            : []),
        ],
        [
          ...(hasActiveMap || hasOverlays
            ? [
                {
                  id: "overlay-visibility",
                  Icon: overlayVisible ? Eye : EyeOff,
                  label: overlayVisible ? t("hideOverlay") : t("showOverlay"),
                  hint: t("railHint.overlayVisibility"),
                  active: !overlayVisible,
                  onClick: onToggleOverlayVisible,
                },
              ]
            : []),
          {
            id: "add-overlay",
            Icon: Plus,
            label: t("addOverlay"),
            hint: t("railHint.addOverlay"),
            onClick: onAddOverlay,
          },
        ],
        [
          {
            id: "record-track",
            Icon: recording ? Square : Circle,
            label: recording ? t("stopRecording") : t("recordTrack"),
            hint: recording ? t("railHint.stopRecording") : t("railHint.recordTrack"),
            tone: recording ? RailTone.Danger : RailTone.Quiet,
            onClick: onToggleRecording,
          },
        ],
      ]}
    />
  );
};
