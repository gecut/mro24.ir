import { cityPlace } from "@repo/map";

import type { AddressPosition } from "./address.schema";

/** Where the map opens for an address without a point. It is never saved as the point. */
export const firstPlace: AddressPosition = cityPlace;
