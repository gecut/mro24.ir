import { Skeleton } from "@heroui/react";

/** Has the height of the card that says how the payment ended. */
export function PaymentResultSkeleton() {
  return (
    <div aria-busy="true" aria-label="در حال بارگذاری" className="skeleton-delay" role="status">
      <div data-page-frame="">
        <Skeleton className="h-[292px] w-full rounded-3xl" />
      </div>
    </div>
  );
}
