# One map for the shop: design

Approved by the owner on 2027-01-01, in chat. Plan: [2027-01-01-shop-map.md](../plans/2027-01-01-shop-map.md).

## Why

The storefront had one map, hidden by a fault; the panel had none. Every map of the web app and of the panel now stands on one core: MapLibre with the tiles of Neshan, in the light look of the storefront, at the lowest cost and with nothing that can stop an order.

## Decisions

- **Library:** `@neshan-maps-platform/maplibre-sdk`. Plain `maplibre-gl` cannot read the encoded `nsh://` tiles.
- **Access of the web key:** «تایل نقشه - کیت توسعه maplibre» only. Measured with a real key: opening the map asks for base tiles alone. The style drops the sources for traffic and points of interest, so they can never be asked for.
- **Style:** the light style of Neshan is kept as a file in the repository and recoloured by a pure function. Light only: near-white land, white streets with grey edges, dark text, pale green parks, pale blue water, flat, without 3D. Pins and rings have the brand colour of the shop identity. To redraw it, export a file from the style editor of Neshan and put it in the place of the base file.
- **Logo and copyright of Neshan** stay. Its terms forbid hiding them.
- **Storefront:** the address form keeps its behaviour (the pin is the middle of the map).
- **Panel, courier:** a click sets the shop, a drag moves it, and each ring is resized by its handle. The number fields stay and always work.
- **Panel, order:** the place of the customer opens inside the card on a click, so no tile is loaded unasked. The Google Maps link stays for the route.
- **Without a key, or when the map fails,** every form works as before.

## Approaches

1. **One package `packages/map` for both apps (chosen).** One place for style, key handling and failures.
2. A copy in each app: two styles and two sets of faults.
3. Plain `maplibre-gl` with a decoder of our own: breaks when Neshan changes its tiles.

## Not in this work

Own vector tiles, search of places, routes, a dark map.
