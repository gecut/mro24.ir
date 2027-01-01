import Link from "next/link";

/** The cart without products, on the cart page and at the checkout. */
export function CartEmptyState() {
  return (
    <div className="flex w-full flex-col items-center justify-center gap-4 rounded-3xl bg-default/60 p-6">
      <p className="text-base font-extrabold text-foreground">سبد خرید شما خالی است</p>
      <p className="text-xs text-muted">برای انتخاب میوه، لبنیات و کالاهای روزانه به فروشگاه بروید.</p>
      <Link
        className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover sm:h-auto sm:py-3"
        href="/shop"
      >
        مشاهده محصولات فروشگاه
      </Link>
    </div>
  );
}
