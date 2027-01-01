export type MapPlace = { lat: number; lng: number };

/** A circle on the map. `id` comes back when somebody drags its edge. */
export type MapRing = { id: string; radiusKm: number };

export type OpenShopMapOptions = {
  container: HTMLElement;
  /** The web key of Neshan. The library sends it with every tile, so it is public: its list of domains protects it. */
  key: string;
  /** The map cannot be shown. It is not called for a tile that is missing once the map stands. */
  onFail: (error: unknown) => void;
  /** The middle of the map moved, by hand or by a command. With it, a click brings its place to the middle. */
  onMove?: (middle: MapPlace) => void;
  /** A click on a free place of the map. */
  onPick?: (place: MapPlace) => void;
  /** The first part of the map can be seen; the rest comes while the person already moves it. */
  onReady: () => void;
  start: MapPlace & { zoom: number };
};

export type ShopMap = {
  /** Shows the whole circle. */
  fit: (middle: MapPlace, radiusKm: number) => void;
  goTo: (place: MapPlace, zoom: number) => void;
  remove: () => void;
  /** Puts the pin there, or takes it away. With `onDrop` a person can drag it. */
  showPin: (place: MapPlace | null, onDrop?: (place: MapPlace) => void) => void;
  /** Draws these circles in place of the former ones. With `onResize` each has a handle on its edge. */
  showRings: (middle: MapPlace, rings: readonly MapRing[], onResize?: (id: string, radiusKm: number) => void) => void;
  zoomIn: () => void;
  zoomOut: () => void;
};

export type OpenShopMap = (options: OpenShopMapOptions) => ShopMap;
