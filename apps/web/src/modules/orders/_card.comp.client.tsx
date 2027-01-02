"use client";

import { Button, Skeleton } from "@heroui/react";
import { ChatRoundDots } from "@solar-icons/react-perf/category/messages/Linear";
import { useEffect, useRef, useState } from "react";

import { OrderReviewSheet } from "@/modules/reviews";
import { formatDate } from "@/shared/lib";
import { Price, showToast, useOpening } from "@/shared/ui";

import type { OrderSummary } from "./_api.types";

import { OrderCancelSheet } from "./_cancel-sheet.comp.client";
import { OrderInvoice } from "./_invoice.comp";
import { RefundDestinationSheet } from "./_refund-destination-sheet.comp.client";
import { ReturnRequests } from "./_return-requests.comp.client";
import { ReturnSheet } from "./_return-sheet.comp.client";
import { OrderStatusChip } from "./_status-chip.comp";
import { useOrderCard } from "./card.feature.client";
import { useOrderReturns } from "./returns.feature.client";

export type OrderCardProps = {
  /** A link asked for this order: the page goes to it. */
  isLinked: boolean;
  isOpen: boolean;
  onChanged: (order: OrderSummary) => void;
  onOpenChange: (open: boolean) => void;
  order: OrderSummary;
};

type Sheet = "cancel" | "refund-destination" | "return" | "review";

const buttonClass = "w-full rounded-lg px-3 py-1.5 text-xs font-bold";

/** The invoice while it is read, in the shape of `OrderInvoice`: heading, two lines, shipping, address and total. */
function InvoiceSkeleton() {
  return (
    <div className="flex min-h-75 flex-col justify-between gap-3 rounded-lg bg-background p-4" role="status">
      <span className="sr-only">در حال دریافت فاکتور...</span>
      <div className="flex items-center justify-between pb-2">
        <Skeleton className="h-4 w-24 rounded" />
        <Skeleton className="h-3 w-16 rounded" />
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-4 w-full rounded" />
        ))}
      </div>
      <Skeleton className="h-4 w-3/4 rounded" />
      <div className="pt-2.5">
        <Skeleton className="h-5 w-full rounded" />
      </div>
    </div>
  );
}

/** One order: its state, its invoice in place, and what the member can still do with it. */
export function OrderCard({ isLinked, isOpen, onChanged, onOpenChange, order }: OrderCardProps) {
  const card = useRef<HTMLDivElement>(null);
  const detailsButton = useRef<HTMLButtonElement>(null);
  // Each button keeps its own wait: a press on the other one does not take it away.
  const [isReturnWaiting, setReturnWaiting] = useState(false);
  const [isRefundWaiting, setRefundWaiting] = useState(false);
  const [isCancelled, setCancelled] = useState(false);
  const [sheet, setSheet] = useState<null | Sheet>(null);
  const { can, cancel, detail, ensureDetail, error, isPaying, isPending, pay, refresh } = useOrderCard({ isOpen, onChanged, order, tell: showToast });
  const returns = useOrderReturns({ order: { id: order.id, returns: detail?.returns ?? [] }, refreshOrder: refresh, tell: showToast });
  const returnOpening = useOpening(sheet === "return");
  const refundOpening = useOpening(sheet === "refund-destination");
  const sheetProps = (name: Sheet) => ({ isOpen: sheet === name, onOpenChange: (open: boolean) => setSheet(open ? name : null) });

  useEffect(() => {
    if (isLinked) card.current?.scrollIntoView({ block: "center" });
  }, [isLinked]);

  // The button of a cancellation leaves with it, so the focus goes to the details of the same card.
  const hasLostCancel = isCancelled && !can.cancel;

  useEffect(() => {
    if (!hasLostCancel) return;
    let frame = requestAnimationFrame(function look() {
      // The sheet holds the focus until it has left.
      if (document.activeElement?.closest('[role="dialog"]')) frame = requestAnimationFrame(look);
      else {
        if (document.activeElement === document.body) detailsButton.current?.focus();
        // Once: a page that is kept and shown again does not move the focus.
        setCancelled(false);
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [hasLostCancel]);

  async function cancelOrder() {
    const isDone = await cancel.run();

    if (isDone) setCancelled(true);

    return isDone;
  }

  async function openReturn() {
    setReturnWaiting(true);
    // The form needs the requests of before, to know an answer that got lost on the way.
    if ((await ensureDetail()) && (await returns.open()) === "form") setSheet("return");
    setReturnWaiting(false);
  }

  async function openRefundDestination() {
    setRefundWaiting(true);
    if (await ensureDetail()) setSheet("refund-destination");
    setRefundWaiting(false);
  }

  return (
    <div className="flex flex-col rounded-3xl bg-default/60 p-6" ref={card}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-sm font-extrabold text-foreground">سفارش {order.number}</span>
            <span className="text-xs text-muted">{formatDate(order.createdAt)}</span>
          </div>

          <OrderStatusChip status={order.status} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          {/* While the order is read the line keeps its place, so the amount does not move when it comes. A closed card reads nothing. */}
          {detail ? <span>روش ارسال: {detail.shippingMethod.title}</span> : isOpen && !error ? <Skeleton className="h-4 w-24 rounded" /> : null}
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground">
            مبلغ کل: <Price amount={order.finalAmount} />
          </span>
        </div>
      </div>

      <div
        aria-hidden={!isOpen}
        className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpen ? "mt-3 grid-rows-[1fr] opacity-100" : "pointer-events-none mt-0 grid-rows-[0fr] opacity-0"
        }`}
        inert={!isOpen}
      >
        <div className="overflow-hidden">
          {detail ? (
            <OrderInvoice order={detail}>
              {detail.returns.length > 0 ? (
                <div className="space-y-2 border-t border-dashed border-zinc-300 pt-3">
                  <p className="font-extrabold text-foreground">درخواست‌های مرجوعی</p>
                  <ReturnRequests photoUrl={returns.photoUrl} requests={detail.returns} />
                </div>
              ) : null}
            </OrderInvoice>
          ) : error ? (
            <div className="space-y-3 rounded-lg bg-background p-4 text-xs text-muted" role="status">
              <p>{error}</p>
              <Button className="rounded-lg px-3 py-1.5 text-xs font-bold" onPress={() => void refresh()} size="sm" variant="primary">
                تلاش دوباره
              </Button>
            </div>
          ) : (
            <InvoiceSkeleton />
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button
          aria-expanded={isOpen}
          className={`${buttonClass} ${isOpen ? "" : "bg-background text-foreground"}`}
          fullWidth
          onPress={() => onOpenChange(!isOpen)}
          ref={detailsButton}
          size="sm"
          variant={isOpen ? "primary" : "tertiary"}
        >
          {isOpen ? "بستن جزئیات" : "جزئیات سفارش"}
        </Button>

        <Button className={buttonClass} fullWidth onPress={() => setSheet("review")} size="sm" variant="secondary">
          <ChatRoundDots size={15} />
          ارسال نظر
        </Button>

        {can.pay ? (
          <Button className={buttonClass} fullWidth isDisabled={isPending && !isPaying} isPending={isPaying} onPress={() => void pay()} size="sm" variant="primary">
            {isPaying ? "در حال انتقال..." : "پرداخت دوباره"}
          </Button>
        ) : null}
        {can.submitRefundDestination ? (
          <Button className={buttonClass} fullWidth isPending={isRefundWaiting} onPress={() => void openRefundDestination()} size="sm" variant="primary">
            ثبت حساب بازگشت وجه
          </Button>
        ) : null}
        {/* `isPending` and not `isDisabled`: a disabled button drops the focus, and the closing sheet gives it back here. */}
        {can.requestReturn ? (
          <Button className={`${buttonClass} bg-background text-foreground data-pending:opacity-(--disabled-opacity)`} fullWidth isPending={isReturnWaiting || returns.isOpening} onPress={() => void openReturn()} size="sm" variant="tertiary">
            درخواست مرجوعی
          </Button>
        ) : null}
        {can.cancel ? (
          <Button className={buttonClass} fullWidth isDisabled={isPending} onPress={() => setSheet("cancel")} size="sm" variant="danger">
            لغو سفارش
          </Button>
        ) : null}
      </div>

      <OrderCancelSheet {...sheetProps("cancel")} cancel={{ ...cancel, run: cancelOrder }} isPending={isPending} orderNumber={order.number} />
      {detail && refundOpening > 0 ? (
        <RefundDestinationSheet key={`refund-${refundOpening}`} {...sheetProps("refund-destination")} onSubmitted={refresh} order={detail} />
      ) : null}
      {detail && returns.options && returnOpening > 0 ? (
        <ReturnSheet key={`return-${returnOpening}`} {...sheetProps("return")} options={returns.options} order={detail} returns={returns} />
      ) : null}
      <OrderReviewSheet
        {...sheetProps("review")}
        onSaved={() => {
          onOpenChange(true);
          void refresh();
        }}
        order={order}
      />
    </div>
  );
}
