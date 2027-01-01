import type { NotificationOutboxEvent } from "@repo/contracts/cms";

import { match } from "ts-pattern";

import type { SmsTokenData } from "@/modules/sms";

export type EventContext = {
  adminPhones: string[];
  inquiry?: { fullName: string };
  order?: {
    carrier: string;
    customerPhone: string;
    finalAmount: number;
    id: number;
    /** The customer takes the goods at the shop. */
    isPickup: boolean;
    number: string;
    trackingCode: string | null;
    wasPaid: boolean;
  };
  refund?: { amount: number };
  variant?: { name: string };
};

export type PlannedMessage =
  | { audience: "customer"; recipient: string; sms: SmsTokenData }
  | { audience: "admin"; recipient: string; sms: SmsTokenData };

type EventOrder = NonNullable<EventContext["order"]>;

function required<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("NOTIFICATION_CONTEXT_MISSING");

  return value;
}

const toCustomer = (order: EventOrder, sms: SmsTokenData): PlannedMessage => ({ audience: "customer", recipient: order.customerPhone, sms, });

const toAdmins = (context: EventContext, sms: SmsTokenData): PlannedMessage[] =>
  context.adminPhones.map((recipient) => ({ audience: "admin", recipient, sms, }));

/** An order-status message whose only token is the order number. */
function orderStatusMessage(
  context: EventContext,
  key:
    | "order-delivered"
    | "order-expired"
    | "order-placed"
    | "order-processing"
    | "order-ready"
    | "payment-not-accepted"
    | "return-approved"
    | "return-rejected",
): PlannedMessage[] {
  const order = required(context.order);

  return [toCustomer(order, { key, orderNumber: order.number, })];
}

/** Maps one domain event to its customer message and its admin messages (one per admin phone). */
export function planEventMessages(
  event: NotificationOutboxEvent,
  context: EventContext,
): PlannedMessage[] {
  return match(event)
    .with({ type: "order.placed", }, () => orderStatusMessage(context, "order-placed"))
    .with({ type: "order.processing", }, () => orderStatusMessage(context, "order-processing"))
    .with({ type: "order.delivered", }, () => orderStatusMessage(context, "order-delivered"))
    .with({ type: "order.expired", }, () => orderStatusMessage(context, "order-expired"))
    .with({ type: "payment.rejected", }, () => orderStatusMessage(context, "payment-not-accepted"))
    .with({ type: "order.shipped", }, () => {
      const order = required(context.order);

      // Nothing was sent: the goods wait at the shop.
      if (order.isPickup) return orderStatusMessage(context, "order-ready");

      return [toCustomer(order, {
        carrier: order.carrier,
        key: "order-shipped",
        orderNumber: order.number,
        trackingCode: order.trackingCode,
      })];
    })
    .with({ type: "payment.verified", }, ({ payload, }) => {
      if (!payload.succeeded) return [];
      const order = required(context.order);

      return [
        toCustomer(order, { key: "payment-confirmed", orderNumber: order.number, }),
        ...toAdmins(context, { amount: order.finalAmount, key: "admin-new-order", orderNumber: order.number, }),
      ];
    })
    .with({ type: "order.cancelled", }, () => {
      const order = required(context.order);
      const customer = toCustomer(order, { key: "order-cancelled", orderNumber: order.number, });

      return order.wasPaid
        ? [customer, ...toAdmins(context, { key: "admin-order-cancelled", orderNumber: order.number, })]
        : [customer];
    })
    .with({ type: "refund.opened", }, () => {
      const order = required(context.order);

      return toAdmins(context, {
        amount: required(context.refund).amount,
        key: "admin-refund-required",
        orderNumber: order.number,
      });
    })
    .with({ type: "refund.settled", }, () => {
      const order = required(context.order);

      return [toCustomer(order, {
        amount: required(context.refund).amount,
        key: "refund-issued",
        orderNumber: order.number,
      })];
    })
    .with({ type: "return.requested", }, () => toAdmins(context, {
      key: "admin-new-return",
      orderNumber: required(context.order).number,
    }))
    .with({ type: "return.decided", }, ({ payload, }) => match(payload.status)
      .with("approved", () => orderStatusMessage(context, "return-approved"))
      .with("rejected", () => orderStatusMessage(context, "return-rejected"))
      .exhaustive())
    .with({ type: "inquiry.submitted", }, () => toAdmins(context, {
      key: "admin-new-inquiry",
      senderName: required(context.inquiry).fullName,
    }))
    .with({ type: "inventory.low-stock", }, ({ payload, }) => toAdmins(context, {
      key: "admin-low-stock",
      productName: required(context.variant).name,
      quantity: payload.quantity,
    }))
    .exhaustive();
}
