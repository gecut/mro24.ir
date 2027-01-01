/** As much of a MapLibre style as this file touches; the adapter hands the result to the library. */
type StyleLayer = {
  filter?: unknown;
  id: string;
  layout?: Record<string, unknown>;
  minzoom?: number;
  paint?: Record<string, unknown>;
  source?: string;
  "source-layer"?: string;
  type: string;
};
type MapStyle = {
  layers: StyleLayer[];
  name: string;
  projection?: { type: string };
  sources: Record<string, unknown>;
  version: number;
};

/** The neutrals of the storefront, and the few colours that say what a place is. Light only. */
const ground = {
  building: "#ececee",
  edge: "#dcdce0",
  green: "#dcefe3",
  land: "#f8f8f9",
  mainEdge: "#c9c9cf",
  mainStreet: "#e9e9ec",
  place: "#111111",
  quiet: "#f4f4f5",
  street: "#ffffff",
  text: "#52525b",
  water: "#cfe6f3",
} as const;

const greens = ["national_park", "pitch", "park", "heath", "scrub", "orchard", "wood", "grass", "recreation_ground"];
const waters = ["wetland"];

const mainRoads = /highway|motorway|trunk/u;
const edges = /border/u;
const rails = /rail|taxiway|runway|ferry|track path/u;

function landPaint(id: string): Record<string, unknown> {
  if (id === "water") return { "fill-color": ground.water };
  if (id === "residential") return { "fill-color": ground.quiet };

  return {
    "fill-color": ["match", ["get", "type"], greens, ground.green, waters, ground.water, "building", ground.building, ground.quiet],
  };
}

function linePaint(id: string, layer: string | undefined): Record<string, unknown> {
  if (layer === "waterway") return { "line-color": ground.water };
  if (layer === "admin" || rails.test(id)) return { "line-color": ground.mainEdge };
  if (mainRoads.test(id)) return { "line-color": edges.test(id) ? ground.mainEdge : ground.mainStreet };

  return { "line-color": edges.test(id) ? ground.edge : ground.street };
}

function textPaint(layer: string | undefined): Record<string, unknown> {
  return {
    "text-color": layer === "place_label" ? ground.place : ground.text,
    "text-halo-color": ground.street,
    "text-halo-width": 1.2,
  };
}

/** The houses as flat areas: a map that shows one address needs their outline, not their height. */
const flatHouses = ({ filter, id, minzoom, source, "source-layer": layer }: StyleLayer): StyleLayer => (
  { filter, id, minzoom, paint: { "fill-color": ground.building }, source, "source-layer": layer, type: "fill" }
);

const withoutIcons = (rules: Record<string, unknown>) => Object.fromEntries(Object.entries(rules).filter(([name]) => !name.startsWith("icon-")));

/**
 * The font of the page, so the map loads none. The library draws the letters itself when the style names no address for them,
 * and it reads the weight out of the first name, which belongs to no font.
 */
function pageFont(layout: Record<string, unknown>, families: string): Record<string, unknown> {
  const weight = /bold/iu.test(JSON.stringify(layout["text-font"])) ? "Bold" : "Regular";

  return { ...withoutIcons(layout), "text-font": [`Shop ${weight}`, ...families.split(",").map((family) => family.trim())] };
}

function recoloured(layer: StyleLayer, families: string): StyleLayer {
  const { id, layout, paint, "source-layer": part, type } = layer;

  if (type === "fill-extrusion") return flatHouses(layer);
  const own = {
    background: () => ({ "background-color": ground.land }),
    fill: () => landPaint(id),
    line: () => linePaint(id, part),
    symbol: () => textPaint(part),
  }[type];

  if (!own) return layer;

  return { ...layer, paint: { ...withoutIcons(paint ?? {}), ...own() }, ...(type === "symbol" && layout ? { layout: pageFont(layout, families) } : {}) };
}

/** A name on the map. What is a picture alone, such as the arrow of a one-way street, needs a file of Neshan and says nothing about an address. */
const isPicture = ({ layout, type }: StyleLayer) => type === "symbol" && layout?.["text-field"] === undefined;

/**
 * The light look of the shop on the light style of Neshan. Only the base tiles stay: the sources for traffic and for
 * points of interest go with their layers, so the map can never ask for them, and the key needs no access to them. The
 * fonts and the pictures of Neshan go too, because the map shows no name before they came: with them each opening waited
 * for about ten files more. `families`: the `font-family` of the page.
 */
export function shopStyle({ layers, name, sources, version }: MapStyle, families: string): MapStyle {
  return {
    layers: layers
      .filter((layer) => (layer.source === undefined || layer.source === "composite") && !isPicture(layer))
      .map((layer) => recoloured(layer, families)),
    name,
    projection: { type: "mercator" },
    sources: { composite: sources.composite },
    version,
  };
}
