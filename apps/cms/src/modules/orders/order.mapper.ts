import { type orderDetailSchema, type OrderReturn, type orderSummarySchema, type OwnReview, pricingSnapshotSchema } from "@repo/contracts/cms";
import { orderEntity } from "@repo/schema/orders/order";
import { orderItemEntity } from "@repo/schema/orders/order-item";
import * as z from "zod";

import type { CustomerCancelUntil } from "@/modules/settings";

import { refundProjection } from "@/modules/refunds";

import type { Order, OrderItem, OrderRefund } from "../../generated/payload-types";

import { orderAddressSnapshot } from "./address-snapshot.util";
import { customerActions } from "./lifecycle.service";
import { mapPosition } from "./map-position.util";
import { readTaxSnapshot } from "./tax-snapshot.util";
import { trackingUrl } from "./tracking.util";

export type OrderSummary = z.output<typeof orderSummarySchema>;
export type OrderDetail = z.output<typeof orderDetailSchema>;

export type SummaryContext = {
  customerCancelUntil: CustomerCancelUntil;
  hasVerifyingAttempt: boolean;
  needsRefundDestination: boolean;
  takesReturns: boolean;
};

/** Whether the customer takes the goods at the shop. An order from before the carriers were recorded was sent. */
export function isPickup(order: Pick<Order, "shippingMethodSnapshot">): boolean {
  return order.shippingMethodSnapshot.provider === "pickup";
}

/** The customer-facing summary of an order; its actions come from the lifecycle rules. */
export function toOrderSummary(order: Order, context: SummaryContext): OrderSummary {
  const status = order.status ?? "pending-payment";

  return {
    availableActions: customerActions({
      customerCancelUntil: context.customerCancelUntil,
      hasVerifyingAttempt: context.hasVerifyingAttempt,
      needsRefundDestination: context.needsRefundDestination,
      status,
      takesReturns: context.takesReturns,
    }),
    createdAt: order.createdAt,
    finalAmount: order.finalAmount,
    id: order.id,
    isPickup: isPickup(order),
    number: order.number,
    status,
  };
}

/** One order line as the customer sees it. */
export function projectOrderItem(item: OrderItem) {
  const pricingSnapshot = pricingSnapshotSchema.parse(item.pricingSnapshot);
  const productSnapshot = orderItemEntity.fields.productSnapshot.schema.parse(item.productSnapshot);

  return {
    id: item.id,
    lineTotal: item.lineTotal,
    pricingSnapshot,
    productSnapshot,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
  };
}

/** The tracking link of the order; a template that does not give a valid URL yields no link. */
export function orderTrackingUrl(order: Order): string | null {
  const url = trackingUrl(order.shippingMethodSnapshot.trackingUrlTemplate ?? null, order.trackingCode ?? null);

  return url !== null && z.url().safeParse(url).success ? url : null;
}

/** Where the order goes and who takes it, as the order recorded them; null for a pickup. */
export function orderAddress(order: Order) {
  const stored = orderAddressSnapshot(order);

  if (stored === null) return null;

  return {
    addressLine: stored.addressLine,
    city: stored.city,
    phone: stored.recipientPhone,
    plaque: stored.plaque ?? null,
    position: mapPosition(stored),
    postalCode: stored.postalCode ?? null,
    province: stored.province ?? null,
    receiverName: [stored.recipientFirstName, stored.recipientLastName].join(" "),
    unit: stored.unit ?? null,
  };
}

/** The buyer as the order recorded them. */
export function orderBuyer({ customerSnapshot }: Pick<Order, "customerSnapshot">) {
  return {
    name: [customerSnapshot.firstName, customerSnapshot.lastName].join(" "),
    phone: customerSnapshot.phone,
  };
}

/** The shipping method as the order recorded it. */
export function orderShippingMethod({ shippingMethodSnapshot }: Pick<Order, "shippingMethodSnapshot">) {
  return {
    deliveryEstimate: shippingMethodSnapshot.deliveryEstimate,
    paymentMode: shippingMethodSnapshot.paymentMode ?? null,
    provider: shippingMethodSnapshot.provider ?? null,
    title: shippingMethodSnapshot.title,
  };
}

/** The customer-facing detail of an order: the summary plus its address, lines, refunds, returns, reviews, amounts and shipment. */
export function toOrderDetail(
  order: Order,
  parts: {
    context: SummaryContext;
    items: OrderItem[];
    paidAt: null | string;
    refunds: OrderRefund[];
    returns: OrderReturn[];
    reviews: OwnReview[];
  },
): OrderDetail {
  return {
    ...toOrderSummary(order, parts.context),
    address: orderAddress(order),
    customer: orderBuyer(order),
    customerNote: order.customerNote ?? null,
    discountAmount: order.discountAmount,
    discountSnapshot: orderEntity.fields.discountSnapshot.schema.parse(order.discountSnapshot ?? null),
    items: parts.items.map(projectOrderItem),
    paidAt: parts.paidAt,
    refunds: parts.refunds.map(refundProjection),
    returns: parts.returns,
    reviews: parts.reviews,
    shippingAmount: order.shippingAmount,
    shippingMethod: orderShippingMethod(order),
    subtotal: order.subtotal,
    taxAmount: order.taxAmount,
    taxIncludedInPrices: readTaxSnapshot(order.taxSnapshot)?.pricesIncludeTax === true,
    trackingCode: order.trackingCode ?? null,
    trackingUrl: orderTrackingUrl(order),
  };
}
