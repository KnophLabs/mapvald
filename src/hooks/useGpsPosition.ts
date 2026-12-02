import { useEffect, useRef, useState } from "react";

export enum GpsStatus {
  Idle = "IDLE",
  Requesting = "REQUESTING",
  Active = "ACTIVE",
  Denied = "DENIED",
  Unavailable = "UNAVAILABLE",
}

export interface GpsPosition {
  lat: number;
  lon: number;
  accuracy: number;
  timestamp: number;
}

export interface UseGpsPositionResult {
  status: GpsStatus;
  position: GpsPosition | null;
  enabled: boolean;
  enable: () => void;
  disable: () => void;
}

export const useGpsPosition = (): UseGpsPositionResult => {
  const [enabled, setEnabled] = useState<boolean>(false);
  const [status, setStatus] = useState<GpsStatus>(GpsStatus.Idle);
  const [position, setPosition] = useState<GpsPosition | null>(null);
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) {
      if (watchIdRef.current !== null && typeof navigator !== "undefined") {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setStatus(GpsStatus.Idle);
      return;
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus(GpsStatus.Unavailable);
      return;
    }
    setStatus(GpsStatus.Requesting);
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setPosition({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
        });
        setStatus(GpsStatus.Active);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) setStatus(GpsStatus.Denied);
        else setStatus(GpsStatus.Unavailable);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
    watchIdRef.current = id;

    return (): void => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [enabled]);

  return {
    status,
    position,
    enabled,
    enable: (): void => setEnabled(true),
    disable: (): void => setEnabled(false),
  };
};
