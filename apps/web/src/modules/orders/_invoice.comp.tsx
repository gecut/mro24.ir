import type { ReactNode } from "react";

import { formatNumber } from "@/shared/lib";
import { Price } from "@/shared/ui";

import type { OrderDetail } from "./_api.types";

import { OrderReviews } from "./_reviews.comp";

const dots = <span aria-hidden="true" className="mb-1 min-w-4 flex-1 border-b border-dotted border-zinc-300" />;

function Line({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="flex items-baseline gap-2 text-muted">
      <span className="shrink-0">{label}</span>
      {dots}
      <span className="shrink-0 font-semibold text-foreground">{children}</span>
    </div>
  );
}

const addressText = ({ addressLine, city, plaque, unit }: NonNullable<OrderDetail["address"]>) =>
  [city, addressLine, plaque ? `پلاک ${plaque}` : "", unit ? `واحد ${unit}` : ""].filter(Boolean).join("، ");

/** The invoice inside the card of an order. */
export function OrderInvoice({ children, order }: { children?: ReactNode; order: OrderDetail }) {
  return (
    <div className="space-y-3 rounded-lg bg-background p-4 text-xs">
      <div className="flex items-center justify-between border-b border-dashed border-zinc-300 pb-2">
        <p className="font-extrabold text-foreground">فاکتور سفارش</p>
        <span className="text-[11px] font-bold text-muted">{order.number}</span>
      </div>

      <div className="space-y-2.5">
        {order.items.map(({ id, lineTotal, productSnapshot, quantity }) => (
          <div key={id} className="flex items-baseline gap-2 text-muted">
            <span className="min-w-0 break-words text-foreground">
              {productSnapshot.title}
              {productSnapshot.variantTitle ? ` (${productSnapshot.variantTitle}) × ${formatNumber(quantity)}` : ` × ${formatNumber(quantity)}`}
            </span>
            {dots}
            <span className="shrink-0 font-bold text-foreground">
              <Price amount={lineTotal} />
            </span>
          </div>
        ))}

        {order.discountAmount > 0 ? (
          <Line label="تخفیف">
            <Price amount={order.discountAmount} prefix="−" />
          </Line>
        ) : null}
        <Line label="هزینه ارسال">{order.shippingAmount === 0 ? "رایگان" : <Price amount={order.shippingAmount} />}</Line>
      </div>

      {order.address ? <p className="text-[11px] leading-relaxed break-words text-muted">آدرس تحویل: {addressText(order.address)}</p> : null}

      <div className="flex items-baseline gap-2 border-t border-dashed border-zinc-300 pt-2.5">
        <span className="shrink-0 font-extrabold text-foreground">جمع کل فاکتور</span>
        {dots}
        <span className="shrink-0 text-sm font-black text-primary">
          <Price amount={order.finalAmount} />
        </span>
      </div>

      {children}

      <OrderReviews reviews={order.reviews} />
    </div>
  );
}
