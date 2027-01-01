import maplibre from "@neshan-maps-platform/maplibre-sdk";
import "@neshan-maps-platform/maplibre-sdk/style.css";
import { shopIdentity } from "@repo/schema/content/shop-identity";

import type { MapPlace, MapRing, OpenShopMapOptions, ShopMap } from "./shop-map.types";

import { draggedRadius, placeAt, ringEdge, ringShapes } from "./_ring.util";
import { shopStyle } from "./_style.util";
import { watchTiles } from "./_tile-watch.util";
import { mapCorners } from "./bounds.util";
import baseStyle from "./neshan-light.json";

type LibraryMap = InstanceType<typeof maplibre.Map>;
type Marker = InstanceType<typeof maplibre.Marker>;
type LibraryStyle = Exclude<NonNullable<ConstructorParameters<typeof maplibre.Map>[0]["style"]>, string>;

const { brand } = shopIdentity.colors;
const zoomBounds = { maxZoom: 18, minZoom: 4 } as const;
/** A phone with three pixels for one draws twice as much for a sharpness that nobody sees on a map. */
const sharpest = 2;
const ringSource = "shop-rings";
const kilometres = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 });
/** Each handle stands a little further round its ring, so the handles of close rings do not lie on each other. */
const handleBearing = (index: number) => 90 + index * 40;

/** Six decimals are a tenth of a metre, and the service keeps no more. */
const rounded = (value: number) => Number(value.toFixed(6));
const placeOf = ({ lat, lng }: MapPlace): MapPlace => ({ lat: rounded(lat), lng: rounded(lng) });

/** As much of a tile as this file reads. */
type MapTile = { state: string; tileID: { canonical: { x: number; y: number; z: number }; key: string } };

/** The tile that an event of the library tells of. Its types leave it out. */
const tileOf = (event: object) => (event as { tile?: MapTile }).tile;

/** The library writes the address of the tile into the message, with the key. */
function withoutAddress(error: unknown): unknown {
  return error instanceof Error ? new Error(error.message.replace(/\s*\(?https?:\S+/gu, ""), { cause: error.name }) : error;
}

function createMap({ container, key, start }: OpenShopMapOptions): LibraryMap {
  const map = new maplibre.Map({
    apiKey: key,
    center: [start.lng, start.lat],
    container,
    // Names stand as soon as they are there.
    fadeDuration: 0,
    // North stays up and the map stays flat: a turned map only confuses a person who looks for a street.
    dragRotate: false,
    maxBounds: mapCorners,
    maxPitch: 0,
    pixelRatio: Math.min(window.devicePixelRatio, sharpest),
    // A tile that stands is not asked for again while the map is open.
    refreshExpiredTiles: false,
    renderWorldCopies: false,
    style: shopStyle(baseStyle, getComputedStyle(container).fontFamily) as LibraryStyle,
    // A test holds the style; a check in every browser only costs time.
    validateStyle: false,
    zoom: start.zoom,
    ...zoomBounds,
  });

  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();

  return map;
}

function createPin(map: LibraryMap): ShopMap["showPin"] {
  let pin: Marker | null = null;
  let drop: ((place: MapPlace) => void) | undefined;

  return (place, onDrop) => {
    drop = onDrop;
    if (place === null) {
      pin?.remove();
      pin = null;

      return;
    }
    if (pin === null) {
      pin = new maplibre.Marker({ color: brand }).setLngLat(place).addTo(map);
      pin.on("dragend", () => {
        if (pin) drop?.(placeOf(pin.getLngLat()));
      });
    }
    pin.setLngLat(place).setDraggable(onDrop !== undefined);
  };
}

function handleElement(): HTMLElement {
  const element = document.createElement("div");

  element.className = "shop-map-handle";
  element.dir = "rtl";

  return element;
}

const radiusText = (radiusKm: number) => `${kilometres.format(radiusKm)} کیلومتر`;

function createRings(map: LibraryMap): ShopMap["showRings"] {
  let handles: Marker[] = [];

  const draw = (middle: MapPlace, rings: readonly MapRing[]) => {
    const source = map.getSource(ringSource);

    if (source instanceof maplibre.GeoJSONSource) void source.setData(ringShapes(middle, rings));
  };

  // Without `tolerance: 0` the library drops corners when the map is far away, and a circle gets edges.
  map.addSource(ringSource, { data: { features: [], type: "FeatureCollection" }, tolerance: 0, type: "geojson" });
  map.addLayer({ id: `${ringSource}-area`, paint: { "fill-color": brand, "fill-opacity": 0.08 }, source: ringSource, type: "fill" });
  map.addLayer({ id: `${ringSource}-edge`, paint: { "line-color": brand, "line-width": 2 }, source: ringSource, type: "line" });

  return (middle, rings, onResize) => {
    for (const handle of handles) handle.remove();
    draw(middle, rings);
    handles = rings.map(({ id, radiusKm }, index) => {
      const element = handleElement();
      const handle = new maplibre.Marker({ draggable: onResize !== undefined, element })
        .setLngLat(placeAt(middle, handleBearing(index), radiusKm))
        .addTo(map);
      const dragged = () => draggedRadius(middle, handle.getLngLat());

      element.textContent = radiusText(radiusKm);
      handle.on("drag", () => {
        const radius = dragged();

        element.textContent = radiusText(radius);
        draw(middle, rings.map((ring) => (ring.id === id ? { id, radiusKm: radius } : ring)));
      });
      handle.on("dragend", () => {
        const radius = dragged();

        // Back on the ring, also when the radius is the same as before and nobody draws again.
        handle.setLngLat(placeAt(middle, handleBearing(index), radius));
        onResize?.(id, radius);
      });

      return handle;
    });
  };
}

/** Opens a map of Neshan in the look of the shop. This file brings the whole map library, so load it only for an open map. */
export function openNeshanMap(options: OpenShopMapOptions): ShopMap {
  const { container, onFail, onMove, onPick, onReady } = options;
  const map = createMap(options);
  const size = new ResizeObserver(() => map.resize());
  const showPin = createPin(map);
  let showRings: ShopMap["showRings"] | undefined;
  let isReady = false;
  const tiles = watchTiles<MapTile["tileID"]["canonical"]>({
    onFail,
    onFirst: () => {
      isReady = true;
      onReady();
    },
    retry: (tile) => map.refreshTiles("composite", [tile]),
  });

  size.observe(container);
  map.on("data", (event) => {
    const tile = tileOf(event);

    if (tile?.state === "loaded") tiles.loaded(tile.tileID.key);
  });
  map.on("error", (event) => {
    const error = withoutAddress(event.error);
    const tile = tileOf(event);

    if (tile) tiles.failed(tile.tileID.key, tile.tileID.canonical, error);
    else if (!isReady) onFail(error);
  });
  if (onMove) map.on("moveend", () => onMove(placeOf(map.getCenter())));
  map.on("click", ({ lngLat }: { lngLat: MapPlace }) => {
    if (onPick) onPick(placeOf(lngLat));
    else if (onMove) map.easeTo({ center: [lngLat.lng, lngLat.lat] });
  });

  return {
    fit: (middle, radiusKm) => {
      const bounds = new maplibre.LngLatBounds();

      for (const corner of ringEdge(middle, radiusKm)) bounds.extend(corner);
      map.fitBounds(bounds, { padding: 32 });
    },
    goTo: ({ lat, lng }, zoom) => map.flyTo({ center: [lng, lat], zoom }),
    remove: () => {
      size.disconnect();
      tiles.stop();
      map.remove();
    },
    showPin,
    showRings: (...rings) => {
      showRings ??= createRings(map);
      showRings(...rings);
    },
    zoomIn: () => map.zoomIn(),
    zoomOut: () => map.zoomOut(),
  };
}
