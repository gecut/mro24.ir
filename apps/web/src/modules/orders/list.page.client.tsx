"use client";

import { Button } from "@heroui/react";
import { CheckCircle } from "@solar-icons/react-perf/category/ui/Linear";

import { AccountAsyncState } from "@/modules/account";
import {
  EmptyState,
  LinkButton,
  PageHeader,
  Pagination,
  StatusMessage,
} from "@/shared/ui";

import type { OrderPage } from "./_api.types";

import { OrderListRow } from "./_list-row.comp";
import { OrderStatusFilter } from "./_status-filter.comp.client";
import { useOrderList } from "./list.feature.client";

export function OrdersPage({ initial }: { initial: OrderPage }) {
  const { filter, focusRefFor, message, needsSignIn, page, result, showPage } = useOrderList(initial);

  return (
    <div className="grid gap-6">
      <PageHeader
        className="pb-2"
        description="وضعیت و جزئیات سفارش‌هایتان را اینجا ببینید."
        title="سفارش‌های من"
        titleRef={focusRefFor("heading")}
      />
      <OrderStatusFilter filter={filter} />
      {result && message ? <StatusMessage tone="danger">{message}</StatusMessage> : null}
      {result === null ? (
        <AccountAsyncState focusRef={focusRefFor("status")} message={message} needsSignIn={needsSignIn} />
      ) : result.items.length > 0 ? (
        <ul
          aria-label="فهرست سفارش‌ها"
          className="grid gap-3 md:grid-cols-2 md:gap-4"
          ref={focusRefFor("list")}
          tabIndex={-1}
        >
          {result.items.map((order) => (
            <li key={String(order.id)}>
              <OrderListRow order={order} />
            </li>
          ))}
        </ul>
      ) : filter.status !== null ? (
        <EmptyState
          action={
            <Button onPress={() => filter.choose(null)} variant="secondary">
              دیدن همهٔ سفارش‌ها
            </Button>
          }
          description="وضعیت دیگری را انتخاب کنید یا همهٔ سفارش‌ها را ببینید."
          icon={<CheckCircle className="size-8" />}
          title="سفارشی با این وضعیت ندارید"
        />
      ) : (
        <EmptyState
          action={
            <LinkButton href="/shop" size="lg">
              شروع خرید
            </LinkButton>
          }
          icon={<CheckCircle className="size-8" />}
          description="سفارش‌های ثبت‌شدهٔ شما در اینجا نمایش داده می‌شوند."
          title="هنوز سفارشی ثبت نشده است"
        />
      )}
      <Pagination
        className="mt-8"
        currentPage={page}
        onPageChange={(nextPage) => void showPage(nextPage)}
        totalPages={result?.totalPages ?? 0}
      />
    </div>
  );
}
