import type { PayloadRequest } from "payload";

import {
  availableShippingMethods,
  type CourierZones,
  type DeliveryArea,
  deliveryArea,
  needsAddressPoint,
  resolveProvinceCode,
  type ShippingContext,
  shippingCost,
} from "@repo/schema/checkout/shipping-policy";

import { quoteVariantLines, StockError } from "@/modules/catalog";
import { readCommercePolicy, readStoreSettings } from "@/modules/settings";
import { lockProductsForPricing, relationId } from "@/shared/lib";

import type { ShippingMethod } from "../../generated/payload-types";
import type { ResolveCheckoutOptions, ResolvedCheckout, ResolvedItem, ShippingOption } from "./resolution.types";

import { resolveDiscountEvaluation } from "./discount.service";
import { computeTax } from "./tax-policy.util";

/** Where the shop delivers now; null while no method names its cities. */
export async function readDeliveryArea(req: PayloadRequest): Promise<DeliveryArea | null> {
  const methods = await req.payload.find({
    collection: "shipping-methods",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    where: { active: { equals: true, }, },
  });

  return deliveryArea(methods.docs.map(toShippingOption));
}

/** The courier rings of a stored method, or null when it is not a courier with a shop point and at least one ring. */
function toCourierZones(method: ShippingMethod): CourierZones | null {
  const zones = method.courierZones;

  if (!zones || zones.originLat == null || zones.originLng == null || !zones.rings?.length) return null;

  return {
    originLat: zones.originLat,
    originLng: zones.originLng,
    rings: zones.rings.map((ring) => ({ feeAmount: ring.feeAmount, radiusKm: ring.radiusKm })),
  };
}

/** The checkout rule of a stored method; nullable columns read as "no limit". */
function toShippingOption(method: ShippingMethod): ShippingOption {
  return {
    active: method.active !== false,
    cities: method.cities ?? [],
    courierZones: toCourierZones(method),
    freeAbove: method.freeAbove ?? null,
    id: method.id,
    maximumOrderAmount: method.maximumOrderAmount ?? null,
    method,
    minimumItemCount: method.minimumItemCount ?? null,
    minimumOrderAmount: method.minimumOrderAmount ?? null,
    paymentMode: method.paymentMode,
    price: method.price,
    provider: method.provider,
    provinces: method.provinces ?? [],
    sortOrder: method.sortOrder ?? 0,
  };
}

/** The requested method when the address and cart allow it. */
export function findShippingOption(
  options: ShippingOption[],
  requestedId: string | number | undefined,
): ShippingOption | undefined {
  return requestedId === undefined ? undefined : options.find(({ id, }) => id === Number(requestedId));
}

/** The shipping amount and the order total with the chosen method; no method ships for 0. */
export function checkoutTotals(
  checkout: ResolvedCheckout,
  shipping: ShippingOption | null,
): { finalAmount: number; shippingAmount: number } {
  const shippingAmount = shipping ? shippingCost(shipping, checkout.shippingContext) : 0;

  return {
    finalAmount: checkout.discountResult.discountedSubtotal + shippingAmount + checkout.taxAddedToTotal,
    shippingAmount,
  };
}

export async function resolveCheckout(
  req: PayloadRequest,
  {
    addressId,
    cartId,
    customerId,
    discountCode,
    lockPricing = false,
    now,
  }: ResolveCheckoutOptions,
): Promise<ResolvedCheckout> {
  const carts = await req.payload.find({
    collection: "carts",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
    where: {
      and: [
        { customer: { equals: customerId } },
        { status: { equals: "active" } },
        ...(cartId === undefined ? [] : [{ id: { equals: cartId } }]),
      ],
    },
  });
  const address = addressId === undefined
    ? null
    : await req.payload.findByID({
        collection: "addresses",
        depth: 0,
        id: addressId,
        overrideAccess: false,
        req,
      });
  const shippingMethods = await req.payload.find({
    collection: "shipping-methods",
    depth: 0,
    overrideAccess: false,
    pagination: false,
    req,
    where: { active: { equals: true } },
  });
  const customer = await req.payload.findByID({
    collection: "customers",
    depth: 0,
    id: customerId,
    overrideAccess: false,
    req,
  });
  const cart = carts.docs[0];

  if (!cart) throw new Error("ACTIVE_CART_NOT_FOUND");
  if (address && relationId(address.customer) !== Number(customerId)) {
    throw new Error("ADDRESS_OWNER_MISMATCH");
  }
  if (!customer.firstName?.trim() || !customer.lastName?.trim()) {
    throw new Error("CUSTOMER_PROFILE_INCOMPLETE");
  }

  const cartItems = await req.payload.find({
    collection: "cart-items",
    depth: 2,
    overrideAccess: false,
    pagination: false,
    req,
    where: { cart: { equals: cart.id } },
  });
  let baseItems = cartItems.docs.map((item) => {
    if (
      typeof item.variant === "number" ||
      typeof item.variant.product === "number"
    ) {
      throw new Error("CART_VARIANT_NOT_POPULATED");
    }
    const variant = item.variant;
    const product = variant.product;

    if (typeof product === "number")
      throw new Error("CART_VARIANT_NOT_POPULATED");
    if (
      variant.active === false ||
      product.status !== "published" ||
      (variant.stockQuantity ?? 0) < item.quantity
    ) {
      throw new StockError("INSUFFICIENT_STOCK");
    }

    return {
      item,
      product,
      quantity: item.quantity,
      variant,
    };
  });

  if (baseItems.length === 0) throw new Error("EMPTY_CART");
  if (lockPricing) {
    await lockProductsForPricing(
      req,
      baseItems.map(({ product }) => product.id),
    );
    const refreshedVariants = await req.payload.find({
      collection: "product-variants",
      depth: 1,
      overrideAccess: false,
      pagination: false,
      req,
      where: { id: { in: baseItems.map(({ variant }) => variant.id) } },
    });
    const variantsById = new Map(
      refreshedVariants.docs.map((variant) => [variant.id, variant]),
    );
    baseItems = baseItems.map((item) => {
      const variant = variantsById.get(item.variant.id);

      if (!variant || typeof variant.product === "number") {
        throw new Error("CART_VARIANT_NOT_POPULATED");
      }
      if (
        variant.active === false ||
        variant.product.status !== "published" ||
        (variant.stockQuantity ?? 0) < item.quantity
      ) {
        throw new StockError("INSUFFICIENT_STOCK");
      }

      return { ...item, product: variant.product, variant };
    });
  }
  const pricing = quoteVariantLines(baseItems, now);
  const items: ResolvedItem[] = baseItems.map((item, index) => {
    const line = pricing.lineQuotes[index];

    if (!line) throw new Error("PRICING_QUOTE_INCOMPLETE");

    return {
      ...item,
      appliedTier: line.appliedTier,
      baseUnitPrice: line.baseUnitPrice,
      lineTotal: line.lineTotal,
      pricingSource: line.pricingSource,
      unitPrice: line.effectiveUnitPrice,
    };
  });
  const subtotal = pricing.subtotal;
  const discount = await resolveDiscountEvaluation({
    customerId,
    discountCode,
    items: items.map(({ lineTotal, product }) => ({
      lineTotal,
      productId: product.id,
    })),
    lockDiscount: lockPricing,
    now: now.toISOString(),
    req,
  });
  const settings = await readStoreSettings(req);
  const policy = await readCommercePolicy(req);
  const { discountedSubtotal, } = discount.result;
  const shippingContext: ShippingContext = {
    city: address?.city ?? null,
    discountedSubtotal,
    globalFreeThreshold: policy.shipping.freeShippingThreshold,
    hasAddress: address !== null,
    itemCount: items.reduce((sum, { quantity, }) => sum + quantity, 0),
    point: address && address.lat != null && address.lng != null ? { lat: address.lat, lng: address.lng } : null,
    provinceCode: address ? resolveProvinceCode(address.province) : null,
  };
  const methods = shippingMethods.docs.map(toShippingOption);
  const shippingOptions = availableShippingMethods(methods, shippingContext);
  const tax = computeTax({ discountedSubtotal, tax: settings.tax, });

  return {
    address,
    cart,
    customer,
    discount: discount.discount,
    discountResult: discount.result,
    items,
    needsAddressPoint: needsAddressPoint(methods, shippingContext),
    settings,
    shippingContext,
    shippingOptions,
    subtotal,
    taxAddedToTotal: tax.addedToTotal,
    taxAmount: tax.taxAmount,
    taxSnapshot: tax.snapshot,
  };
}
