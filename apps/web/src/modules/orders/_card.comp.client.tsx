"use client";

import { Button } from "@heroui/react";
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

/** One order: its state, its invoice in place, and what the member can still do with it. */
export function OrderCard({ isLinked, isOpen, onChanged, onOpenChange, order }: OrderCardProps) {
  const card = useRef<HTMLDivElement>(null);
  const [sheet, setSheet] = useState<null | Sheet>(null);
  const { can, cancel, detail, ensureDetail, error, isPending, pay, refresh } = useOrderCard({ isOpen, onChanged, order, tell: showToast });
  const returns = useOrderReturns({ order: { id: order.id, returns: detail?.returns ?? [] }, refreshOrder: refresh, tell: showToast });
  const returnOpening = useOpening(sheet === "return");
  const refundOpening = useOpening(sheet === "refund-destination");
  const sheetProps = (name: Sheet) => ({ isOpen: sheet === name, onOpenChange: (open: boolean) => setSheet(open ? name : null) });

  useEffect(() => {
    if (isLinked) card.current?.scrollIntoView({ block: "center" });
  }, [isLinked]);

  async function openReturn() {
    // The form needs the requests of before, to know an answer that got lost on the way.
    if ((await ensureDetail()) && (await returns.open()) === "form") setSheet("return");
  }

  async function openRefundDestination() {
    if (await ensureDetail()) setSheet("refund-destination");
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
          {detail ? <span>روش ارسال: {detail.shippingMethod.title}</span> : null}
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
          ) : (
            <div className="space-y-3 rounded-lg bg-background p-4 text-xs text-muted" role="status">
              <p>{error ?? "در حال دریافت فاکتور..."}</p>
              {error ? (
                <Button className="rounded-lg px-3 py-1.5 text-xs font-bold" onPress={() => void refresh()} size="sm" variant="primary">
                  تلاش دوباره
                </Button>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button
          aria-expanded={isOpen}
          className={`${buttonClass} ${isOpen ? "" : "bg-background text-foreground"}`}
          fullWidth
          onPress={() => onOpenChange(!isOpen)}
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
          <Button className={buttonClass} fullWidth isDisabled={isPending} onPress={() => void pay()} size="sm" variant="primary">
            پرداخت دوباره
          </Button>
        ) : null}
        {can.submitRefundDestination ? (
          <Button className={buttonClass} fullWidth onPress={() => void openRefundDestination()} size="sm" variant="primary">
            ثبت حساب بازگشت وجه
          </Button>
        ) : null}
        {/* `isPending` and not `isDisabled`: a disabled button drops the focus, and the closing sheet gives it back here. */}
        {can.requestReturn ? (
          <Button className={`${buttonClass} bg-background text-foreground data-pending:opacity-(--disabled-opacity)`} fullWidth isPending={returns.isOpening} onPress={() => void openReturn()} size="sm" variant="tertiary">
            درخواست مرجوعی
          </Button>
        ) : null}
        {can.cancel ? (
          <Button className={buttonClass} fullWidth isDisabled={isPending} onPress={() => setSheet("cancel")} size="sm" variant="danger">
            لغو سفارش
          </Button>
        ) : null}
      </div>

      <OrderCancelSheet {...sheetProps("cancel")} cancel={cancel} isPending={isPending} orderNumber={order.number} />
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
