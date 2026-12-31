"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { TrashBinTrashIcon } from "@solar-icons/react/linear";
import { ProductCard } from "@/components/features/products/ProductCard";
import { Price } from "@/components/ui/Price";
import { QuantityCounter } from "@/components/ui/QuantityCounter";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { useStore } from "@/hooks/useStore";
import {
  getCartLineKey,
  getMaxOrderQuantity,
  getPrimaryMedia,
  getVariantById,
} from "@/lib/product";
import type { Product } from "@/types/product";

interface CartViewProps {
  suggestedProducts: Product[];
}

export function CartView({ suggestedProducts }: CartViewProps) {
  const router = useRouter();
  const {
    cartItems,
    cartSubtotal,
    setCartQuantity,
    removeFromCart,
    verifyServerSession,
    isVerifyingSession,
    openAuthModal,
  } = useStore();

  const handleConfirmCart = async () => {
    if (cartItems.length === 0 || isVerifyingSession) return;

    const session = await verifyServerSession();
    if (!session.valid || !session.user) {
      openAuthModal({
        reason:
          session.reason === "expired"
            ? "نشست کاربری شما منقضی شده است. برای انتخاب آدرس و ادامه خرید دوباره وارد شوید."
            : "برای انتخاب آدرس تحویل و ثبت سفارش، لطفاً وارد حساب کاربری خود شوید.",
        redirectTo: "/checkout",
      });
      return;
    }

    router.push("/checkout");
  };

  const totalDiscount = cartItems.reduce((sum, item) => {
    const variant = getVariantById(item.product, item.variantId);
    if (variant.pricing.basePrice > variant.pricing.salePrice) {
      return (
        sum +
        Math.round(
          (variant.pricing.basePrice - variant.pricing.salePrice) *
            item.quantity,
        )
      );
    }
    return sum;
  }, 0);

  if (cartItems.length === 0) {
    return (
      <div className="w-full space-y-8">
        <div className="flex w-full flex-col items-center justify-center gap-4 rounded-3xl bg-default/60 p-6">
          <p className="text-base font-extrabold text-foreground">
            سبد خرید شما خالی است
          </p>
          <p className="text-xs text-muted">
            برای انتخاب میوه، لبنیات و کالاهای روزانه به فروشگاه بروید.
          </p>
          <Link
            href="/products"
            className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover sm:h-auto sm:py-3"
          >
            مشاهده محصولات فروشگاه
          </Link>
        </div>

        {suggestedProducts.length > 0 ? (
          <section className="space-y-4">
            <SectionHeading title="پیشنهادهای فروشگاه" />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
              {suggestedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:col-span-8 lg:content-start">
          {cartItems.map((item) => {
            const variant = getVariantById(item.product, item.variantId);
            const media = getPrimaryMedia(item.product);
            const maxOrderQty = getMaxOrderQuantity(variant);

            return (
              <div
                key={getCartLineKey(item.product.id, variant.id)}
                className="flex h-full w-full flex-col justify-between gap-4 rounded-2xl bg-default/60 p-4"
              >
                <div className="flex items-center gap-3.5">
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="relative h-20 w-24 shrink-0 overflow-hidden rounded-[8px] bg-default/30"
                  >
                    <Image
                      src={media.url}
                      alt={media.alt}
                      fill
                      sizes="96px"
                      className="object-contain p-1.5"
                    />
                  </Link>

                  <div className="min-w-0 flex-1 space-y-1">
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="line-clamp-2 block text-sm font-extrabold text-foreground hover:text-primary sm:text-base"
                    >
                      {item.product.title}
                    </Link>
                    <p className="text-xs text-muted">
                      {item.product.brand.name} — {variant.label}
                    </p>
                    <p className="text-[11px] font-semibold text-primary">
                      قیمت: <Price amount={variant.pricing.salePrice} />
                    </p>
                  </div>
                </div>

                {/* دکمه حذف در سمت راست، دقیقاً کنار دکمه کاهش (-) در چیدمان RTL */}
                <div className="flex w-full items-center gap-1.5">
                  <Button
                    isIconOnly
                    variant="danger"
                    aria-label={`حذف ${item.product.title} از سبد خرید`}
                    onPress={() => removeFromCart(item.product.id, variant.id)}
                    className="size-11! min-h-11! min-w-11! aspect-square shrink-0 rounded-[8px]! p-0! sm:size-9! sm:min-h-9! sm:min-w-9!"
                  >
                    <TrashBinTrashIcon size={17} />
                  </Button>

                  <QuantityCounter
                    ariaLabel={`تعداد ${item.product.title}`}
                    minValue={0}
                    maxValue={maxOrderQty}
                    step={variant.sellingUnit.step}
                    value={item.quantity}
                    onChange={(val) =>
                      setCartQuantity(item.product.id, val, variant.id)
                    }
                    className="min-w-0 flex-1 rounded-[8px]"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <aside className="h-fit space-y-4 rounded-3xl bg-default/60 p-6 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
          <h2 className="text-lg font-black text-foreground">خلاصه سبد خرید</h2>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-muted">
              <span>قیمت کل کالاها</span>
              <Price amount={cartSubtotal + totalDiscount} />
            </div>
            {totalDiscount > 0 ? (
              <div className="flex justify-between font-bold text-primary">
                <span>سود شما از تخفیف‌ها</span>
                <Price amount={totalDiscount} prefix="-" />
              </div>
            ) : null}
            <div className="flex justify-between pt-2 text-sm text-foreground">
              <span className="font-bold">جمع نهایی</span>
              <Price amount={cartSubtotal} className="font-semibold" />
            </div>
          </div>

          <Button
            fullWidth
            variant="primary"
            isDisabled={cartItems.length === 0 || isVerifyingSession}
            onPress={handleConfirmCart}
            className="h-11! min-h-11! w-full rounded-lg text-sm font-bold sm:min-h-12!"
          >
            {isVerifyingSession
              ? "در حال بررسی..."
              : "تأیید سبد خرید و ادامه"}
          </Button>
        </aside>
      </div>

      {suggestedProducts.length > 0 ? (
        <section className="space-y-4">
          <SectionHeading
            title="پیشنهاد محصولات مرتبط"
            subtitle="تکمیل سبد خرید هایپرمارکتی شما"
          />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {suggestedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
