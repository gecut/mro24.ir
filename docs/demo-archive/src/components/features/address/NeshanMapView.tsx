"use client";

import { useEffect, useRef, useState } from "react";
import maplibregl, {
  type Map as NeshanMapLibreInstance,
} from "@neshan-maps-platform/maplibre-sdk";
import "@neshan-maps-platform/maplibre-sdk/style.css";

export interface MapCoordinates {
  lat: number;
  lng: number;
}

export interface NeshanMapControls {
  flyTo: (coords: MapCoordinates, zoom?: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

interface NeshanMapViewProps {
  apiKey?: string;
  style?: string | typeof OSM_FALLBACK_STYLE;
  center: MapCoordinates;
  zoom?: number;
  onCenterChange: (coords: MapCoordinates) => void;
  onMapReady?: (controls: NeshanMapControls) => void;
}

const NESHAN_MAP_KEY = "NESHAN_WEB_KEY_PLACEHOLDER".trim() || "";
const NESHAN_LIGHT_STYLE_URL =
  "https://static.neshan.org/sdk/maplibre/styles/light.json";

const OSM_FALLBACK_STYLE = {
  version: 8 as const,
  sources: {
    osm: {
      type: "raster" as const,
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [
    {
      id: "osm-tiles",
      type: "raster" as const,
      source: "osm",
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

/**
 * Interactive Neshan MapLibre GL map with a fixed center pin.
 * Uses official Neshan vector tiles when NEXT_PUBLIC_NESHAN_MAP_KEY is set,
 * and falls back to an OpenStreetMap raster style on @neshan-maps-platform/maplibre-sdk
 * so the address picker remains fully usable before a web map key is configured.
 */
export function NeshanMapView({
  apiKey = NESHAN_MAP_KEY,
  style,
  center,
  zoom = 15,
  onCenterChange,
  onMapReady,
}: NeshanMapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<NeshanMapLibreInstance | null>(null);
  const initialCenterRef = useRef<MapCoordinates>({
    lat: center.lat,
    lng: center.lng,
  });
  const initialZoomRef = useRef<number>(zoom);
  const onCenterChangeRef = useRef(onCenterChange);
  const onMapReadyRef = useRef(onMapReady);
  const lastCenterRef = useRef<MapCoordinates>({
    lat: Number(center.lat.toFixed(6)),
    lng: Number(center.lng.toFixed(6)),
  });
  const [mapError, setMapError] = useState<string | null>(null);

  const resolvedApiKey = apiKey.trim();
  const resolvedStyle =
    style ?? (resolvedApiKey ? NESHAN_LIGHT_STYLE_URL : OSM_FALLBACK_STYLE);

  useEffect(() => {
    onCenterChangeRef.current = onCenterChange;
  }, [onCenterChange]);

  useEffect(() => {
    onMapReadyRef.current = onMapReady;
  }, [onMapReady]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    let resizeObserver: ResizeObserver | null = null;

    try {
      const start = initialCenterRef.current;
      const map = new maplibregl.Map({
        container,
        style: resolvedStyle,
        center: [start.lng, start.lat],
        zoom: initialZoomRef.current,
        apiKey: resolvedApiKey || "osm-fallback-preview",
        logoPosition: "bottom-left",
        copyRightPosition: "bottom-right",
      });
      mapRef.current = map;

      const handleMoveEnd = () => {
        const currentMap = mapRef.current;
        if (!currentMap) return;
        const next = currentMap.getCenter();
        if (!Number.isFinite(next.lat) || !Number.isFinite(next.lng)) return;

        const roundedLat = Number(next.lat.toFixed(6));
        const roundedLng = Number(next.lng.toFixed(6));
        const prev = lastCenterRef.current;
        if (
          Math.abs(roundedLat - prev.lat) < 0.00001 &&
          Math.abs(roundedLng - prev.lng) < 0.00001
        ) {
          return;
        }
        lastCenterRef.current = { lat: roundedLat, lng: roundedLng };
        onCenterChangeRef.current({ lat: roundedLat, lng: roundedLng });
      };

      map.on("moveend", handleMoveEnd);
      map.on("click", (event) => {
        mapRef.current?.easeTo({
          center: event.lngLat,
          duration: 240,
        });
      });

      resizeObserver = new ResizeObserver(() => {
        mapRef.current?.resize();
      });
      resizeObserver.observe(container);

      onMapReadyRef.current?.({
        flyTo: (coords, targetZoom = 16) => {
          mapRef.current?.flyTo({
            center: [coords.lng, coords.lat],
            zoom: targetZoom,
            duration: 420,
          });
        },
        zoomIn: () => {
          mapRef.current?.zoomIn({ duration: 180 });
        },
        zoomOut: () => {
          mapRef.current?.zoomOut({ duration: 180 });
        },
      });
    } catch {
      queueMicrotask(() => {
        setMapError(
          "بارگذاری نقشه در این مرورگر پشتیبانی نمی‌شود (نیاز به WebGL2).",
        );
      });
    }

    return () => {
      resizeObserver?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [resolvedApiKey, resolvedStyle]);

  if (mapError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-default/40 px-4 text-center text-xs font-bold text-muted">
        {mapError}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="neshan-map-host"
      style={{ position: "absolute", inset: 0 }}
    />
  );
}

export default NeshanMapView;
