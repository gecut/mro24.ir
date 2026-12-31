import { match } from "ts-pattern";

import { findProvince, type ProvinceCode } from "@nexload-sdk/persian/geo";
import { normalizePersianText } from "@nexload-sdk/persian/text";

import type { shippingPaymentModes, shippingProviders } from "./shipping-method.entity";

import { cityKey } from "../fields/index";
import { type GeoPoint, haversineKm } from "./distance.util";

/** One concentric ring of the courier area: a radius from the shop and the flat fee inside it. */
export type CourierRing = { feeAmount: number; radiusKm: number };

/** The courier delivery area: the shop point and the rings around it, innermost first or in any order. */
export type CourierZones = { originLat: number; originLng: number; rings: readonly CourierRing[] };

/** The price and the limits of one method, as far as an order decides them. */
export type ShippingTerms = {
  /** Empty means every city. */
  cities: readonly string[];
  /** For the courier: concentric rings that set the fee by the address point. Null keeps the flat price and the city list. */
  courierZones: CourierZones | null;
  freeAbove: number | null;
  maximumOrderAmount: number | null;
  minimumItemCount: number | null;
  minimumOrderAmount: number | null;
  paymentMode: (typeof shippingPaymentModes)[number];
  price: number;
  /** With `pickup` the customer takes the goods at the shop: no address decides anything. */
  provider: (typeof shippingProviders)[number];
  /** Empty means every province. */
  provinces: readonly string[];
};

/** The fee of the smallest ring that covers the point, or null when the point is beyond every ring. Pure. */
export function courierRingFee(zones: CourierZones, point: GeoPoint): number | null {
  const distance = haversineKm({ lat: zones.originLat, lng: zones.originLng }, point);
  const covering = zones.rings
    .filter((ring) => distance <= ring.radiusKm)
    .toSorted((left, right) => left.radiusKm - right.radiusKm)[0];

  return covering ? covering.feeAmount : null;
}

/** The rings a method prices by, or null. Rings that stay on a method after it became a pickup count for nothing. */
function activeCourierZones(method: Pick<ShippingTerms, "courierZones" | "provider">): CourierZones | null {
  if (method.provider !== "courier" || method.courierZones === null || method.courierZones.rings.length === 0) return null;

  return method.courierZones;
}

export type ShippingRule = ShippingTerms & { active: boolean; id: number; sortOrder: number };

export type ShippingContext = {
  /** The city of the address as the customer wrote it. */
  city: string | null;
  discountedSubtotal: number;
  globalFreeThreshold: number | null;
  /** Without an address only a pickup can be offered. */
  hasAddress: boolean;
  /** The sum of line quantities. */
  itemCount: number;
  /** The point of the address on the map; a zoned courier needs it. Null when the address has none. */
  point: GeoPoint | null;
  provinceCode: ProvinceCode | null;
};

const PROVINCE_WORD = /^استان\s+/u;

/** Resolves free-text province input, such as «استان تهران», to a province code. */
export function resolveProvinceCode(text: string): ProvinceCode | null {
  const normalized = normalizePersianText(text).replace(PROVINCE_WORD, "");

  return findProvince(normalized)?.code ?? null;
}

/** Whether the goods go to an address with this method. */
export function needsAddress({ provider }: Pick<ShippingTerms, "provider">): boolean {
  return provider !== "pickup";
}

/** Whether the method brings goods to the address. */
function reachesAddress(method: ShippingTerms, context: ShippingContext): boolean {
  const { city, hasAddress, point, provinceCode } = context;

  if (!hasAddress) return false;

  // A zoned courier is decided by the point on the map, not by the city or province list.
  const zones = activeCourierZones(method);

  if (zones !== null) return point !== null && courierRingFee(zones, point) !== null;

  if (method.provinces.length > 0 && (provinceCode === null || !method.provinces.includes(provinceCode))) return false;
  if (method.cities.length === 0) return true;
  const key = city === null ? "" : cityKey(city);

  return method.cities.some((name) => cityKey(name) === key);
}

/** Whether the amount and the number of goods are inside the limits of the method. */
function fitsOrder(method: ShippingTerms, { discountedSubtotal, itemCount }: ShippingContext): boolean {
  if (method.minimumOrderAmount !== null && discountedSubtotal < method.minimumOrderAmount) return false;
  if (method.maximumOrderAmount !== null && discountedSubtotal > method.maximumOrderAmount) return false;
  if (method.minimumItemCount !== null && itemCount < method.minimumItemCount) return false;

  return true;
}

/** Whether the address and the goods of an order allow the method. */
export function isShippingMethodOffered(method: ShippingTerms, context: ShippingContext): boolean {
  return (!needsAddress(method) || reachesAddress(method, context)) && fitsOrder(method, context);
}

/** Whether a courier waits only for the point of the address: nobody can say yet if it is inside the rings. */
export function needsAddressPoint(methods: readonly ShippingRule[], context: ShippingContext): boolean {
  return context.hasAddress
    && context.point === null
    && methods.some((method) => method.active && activeCourierZones(method) !== null && fitsOrder(method, context));
}

/** Active methods that match the context, sorted by sortOrder, then id. */
export function availableShippingMethods<T extends ShippingRule>(methods: T[], context: ShippingContext): T[] {
  return methods
    .filter((method) => method.active && isShippingMethodOffered(method, context))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
}

/**
 * What checkout charges for a method before the free-shipping rule: a pay-on-delivery method is paid
 * at the door, so checkout charges nothing and offers no threshold.
 */
function checkoutCharge(method: ShippingTerms, context: ShippingContext): { freeThreshold: number | null; price: number } {
  return match(method.paymentMode)
    .with("pay-on-delivery", () => ({ freeThreshold: null, price: 0, }))
    .with("prepaid", () => ({ freeThreshold: method.freeAbove ?? context.globalFreeThreshold, price: basePrice(method, context), }))
    .exhaustive();
}

/** What a method costs before the free-above rule: a zoned courier charges the fee of the point's ring; others the flat price. */
function basePrice(method: ShippingTerms, context: ShippingContext): number {
  const zones = activeCourierZones(method);

  if (zones !== null && context.point !== null) {
    const fee = courierRingFee(zones, context.point);

    if (fee !== null) return fee;
  }

  return method.price;
}

export function shippingCost(method: ShippingTerms, context: ShippingContext): number {
  const { freeThreshold, price, } = checkoutCharge(method, context);

  return freeThreshold !== null && context.discountedSubtotal >= freeThreshold ? 0 : price;
}

/** How much more the customer must spend for free shipping; null when the method offers none. */
export function freeShippingGap(method: ShippingTerms, context: ShippingContext): number | null {
  const { freeThreshold, } = checkoutCharge(method, context);

  return freeThreshold === null ? null : Math.max(0, freeThreshold - context.discountedSubtotal);
}

/** The cities that a customer can choose from when they write an address. */
export type DeliveryArea = {
  cities: string[];
  /** Every method names its cities, so the shop delivers nowhere else. */
  isClosed: boolean;
};

/** Where the active methods deliver; null while none of them names its cities. A courier with rings asks for a point, not for a city. */
export function deliveryArea(
  methods: ReadonlyArray<Pick<ShippingRule, "active" | "cities" | "courierZones" | "provider">>,
): DeliveryArea | null {
  const deliveries = methods
    .filter((method) => method.active && needsAddress(method))
    .map((method) => ({ cities: activeCourierZones(method) === null ? method.cities : [], }));
  const names = deliveries.flatMap(({ cities }) => cities);

  if (names.length === 0) return null;

  return {
    cities: [...new Map(names.toReversed().map((name) => [cityKey(name), name])).values()]
      .toSorted((left, right) => left.localeCompare(right, "fa")),
    isClosed: deliveries.every(({ cities }) => cities.length > 0),
  };
}
