"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Button,
  Input,
  Label,
  TextArea,
  TextField,
  toast,
} from "@heroui/react";
import {
  BoltIcon,
  DeliveryIcon,
  MapPointAddIcon,
  NotesIcon,
  ShopIcon,
} from "@solar-icons/react/linear";
import { AddressMapPicker } from "@/components/features/address/AddressMapPicker";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Price } from "@/components/ui/Price";
import { SHIPPING_METHODS } from "@/data/user";
import { useValidateDiscountMutation } from "@/hooks/queries/useCatalogQueries";
import { useStore } from "@/hooks/useStore";
import { ApiError } from "@/lib/api";
import {
  clearCheckoutDraft,
  getCheckoutDraftSnapshot,
  getServerCheckoutDraftSnapshot,
  subscribeCheckoutDraft,
  updateCheckoutDraft,
  type CheckoutStep,
} from "@/lib/checkout-storage";
import { formatNumber } from "@/lib/format";
import { formatIranPhone } from "@/lib/phone";
import { getCartLineKey, getVariantById } from "@/lib/product";

function ShippingMethodIcon({ methodId }: { methodId: string }) {
  if (methodId === "ship-express") return <BoltIcon size={18} />;
  if (methodId === "ship-pickup") return <ShopIcon size={18} />;
  return <DeliveryIcon size={18} />;
}

export function CheckoutView() {
  const searchParams = useSearchParams();
  const {
    isAuthenticated,
    openAuthModal,
    verifyServerSession,
    isVerifyingSession,
    cartItems,
    cartSubtotal,
    profile,
    updateProfile,
    addresses,
    selectedAddress,
    setSelectedAddressId,
    addAddress,
    placeOrder,
    isPlacingOrder,
  } = useStore();
  const validateDiscountMutation = useValidateDiscountMutation();

  const draft = useSyncExternalStore(
    subscribeCheckoutDraft,
    getCheckoutDraftSnapshot,
    getServerCheckoutDraftSnapshot,
  );

  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newFullAddress, setNewFullAddress] = useState("");
  const [createdOrderNumber, setCreatedOrderNumber] = useState<string | null>(
    null,
  );

  const requestedPaymentStep =
    searchParams.get("step") === "payment" || draft.step === "payment";
  const step: CheckoutStep =
    isAuthenticated && requestedPaymentStep ? "payment" : "details";

  const selectedShipping =
    SHIPPING_METHODS.find((m) => m.id === draft.selectedShippingId) ??
    SHIPPING_METHODS[0];

  const finalTotal = Math.max(
    0,
    cartSubtotal + selectedShipping.cost - draft.appliedDiscount,
  );

  const effectiveRecipientName =
    profile.fullName.trim() || draft.guestRecipientName.trim();
  const effectiveAddressSummary = selectedAddress?.fullAddress ?? "";

  const handleApplyDiscount = async () => {
    try {
      const result = await validateDiscountMutation.mutateAsync({
        code: draft.discountCode,
        subtotal: cartSubtotal,
      });
      updateCheckoutDraft({ appliedDiscount: result.discountAmount });
      toast.success("کد تخفیف اعمال شد", {
        description: result.description,
      });
    } catch (error) {
      updateCheckoutDraft({ appliedDiscount: 0 });
      toast.danger("کد تخفیف نامعتبر است", {
        description:
          error instanceof Error
            ? error.message
            : "لطفاً کد معتبر وارد کنید (مثلاً MRO10).",
      });
    }
  };

  const handleAddAddress = () => {
    if (!newCity.trim() || !newFullAddress.trim()) {
      toast.warning("لطفاً شهر و نشانی کامل را وارد کنید.");
      return;
    }

    addAddress({
      title: newTitle.trim() || "آدرس جدید",
      recipientName: effectiveRecipientName || "کاربر مستر اُ",
      phone: profile.phone,
      city: newCity.trim(),
      postalCode: "1111111111",
      fullAddress: newFullAddress.trim(),
      isDefault: addresses.length === 0,
    });
    setNewTitle("");
    setNewCity("");
    setNewFullAddress("");
    setShowNewAddress(false);
  };

  /**
   * Server-side session verification before entering the Payment step.
   * If the token in data.json expired or became invalid, opens AuthModal
   * and returns the user directly to the Payment step after re-login.
   */
  const handleProceedToPayment = async () => {
    if (cartItems.length === 0 || isVerifyingSession) return;

    const sessionCheck = await verifyServerSession();

    if (!sessionCheck.valid || !sessionCheck.user) {
      openAuthModal({
        reason:
          sessionCheck.reason === "expired"
            ? "نشست کاربری شما منقضی شده است. برای ورود به مرحله پرداخت لطفاً دوباره وارد شوید."
            : "برای ورود به مرحله پرداخت و ثبت سفارش، لطفاً وارد حساب کاربری خود شوید.",
        onAuthenticated: () => {
          updateCheckoutDraft({ step: "payment" });
          toast.success("ورود تایید شد", {
            description: "اکنون می‌توانید پرداخت و ثبت سفارش را تکمیل کنید.",
          });
        },
      });
      return;
    }

    if (!sessionCheck.user.fullName.trim()) {
      if (!draft.guestRecipientName.trim()) {
        toast.warning("لطفاً نام و نام خانوادگی تحویل‌گیرنده را وارد کنید.");
        return;
      }
      try {
        await updateProfile({ fullName: draft.guestRecipientName.trim() });
      } catch {
        toast.danger("ذخیره نام تحویل‌گیرنده ناموفق بود.");
        return;
      }
    }

    if (!selectedAddress) {
      toast.warning("لطفاً یک آدرس تحویل انتخاب یا ثبت کنید.");
      return;
    }

    updateCheckoutDraft({ step: "payment" });
  };

  const handleSubmitOrder = async () => {
    if (cartItems.length === 0 || isPlacingOrder || isVerifyingSession) return;

    const sessionCheck = await verifyServerSession();
    if (!sessionCheck.valid || !sessionCheck.user) {
      openAuthModal({
        reason:
          sessionCheck.reason === "expired"
            ? "اعتبار نشست شما منقضی شده است. پس از ورود مجدد، دقیقاً در همین مرحله پرداخت ادامه می‌دهید."
            : "برای نهایی‌کردن پرداخت و ثبت سفارش باید وارد حساب کاربری خود شوید.",
        onAuthenticated: () => {
          updateCheckoutDraft({ step: "payment" });
          toast.success("نشست کاربری تمدید شد", {
            description: "اکنون روی «پرداخت و ثبت سفارش» کلیک کنید.",
          });
        },
      });
      return;
    }

    if (!sessionCheck.user.fullName.trim()) {
      if (!draft.guestRecipientName.trim()) {
        updateCheckoutDraft({ step: "details" });
        toast.warning("لطفاً پیش از پرداخت، نام تحویل‌گیرنده را تکمیل کنید.");
        return;
      }
      await updateProfile({ fullName: draft.guestRecipientName.trim() });
    }

    if (!effectiveAddressSummary) {
      updateCheckoutDraft({ step: "details" });
      toast.warning("لطفاً پیش از پرداخت، آدرس تحویل را ثبت یا انتخاب کنید.");
      return;
    }

    try {
      const order = await placeOrder({
        shippingMethod: selectedShipping.title,
        shippingCost: selectedShipping.cost,
        discountAmount: draft.appliedDiscount,
        addressSummary: effectiveAddressSummary,
        notes: draft.orderNotes,
      });
      clearCheckoutDraft();
      setCreatedOrderNumber(order.orderNumber);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        openAuthModal({
          reason:
            error.message ||
            "اعتبار نشست شما پایان یافته است. برای تکمیل پرداخت دوباره وارد شوید.",
          onAuthenticated: () => {
            updateCheckoutDraft({ step: "payment" });
          },
        });
        return;
      }

      toast.danger("ثبت سفارش ناموفق بود", {
        description:
          error instanceof Error ? error.message : "لطفاً دوباره تلاش کنید.",
      });
    }
  };

  if (createdOrderNumber) {
    return (
      <div className="space-y-4 rounded-3xl bg-default/60 p-6 text-right">
        <span className="inline-block rounded-lg bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground">
          سفارش ثبت شد
        </span>
        <h2 className="text-xl font-black text-foreground">
          سفارش شما با شماره {createdOrderNumber} با موفقیت ثبت گردید
        </h2>
        <p className="text-xs text-muted">
          سفارش شما به بخش «سفارشات انجام شده» در داشبورد کاربری اضافه شد.
        </p>
        <div className="flex flex-wrap justify-start gap-3 pt-2">
          <Link
            href="/dashboard"
            className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-bold text-primary-foreground hover:bg-primary-hover sm:h-auto sm:py-3"
          >
            مشاهده در داشبورد
          </Link>
          <Link
            href="/products"
            className="inline-flex h-11 items-center justify-center rounded-lg bg-background px-6 text-sm font-bold text-foreground hover:bg-default/30 sm:h-auto sm:py-3"
          >
            بازگشت به فروشگاه
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        {step === "payment" ? (
          <section className="space-y-5 rounded-3xl bg-default/60 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <span className="inline-block rounded-lg bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground">
                  مرحله نهایی پرداخت
                </span>
                <h2 className="text-base font-extrabold text-foreground">
                  بررسی نهایی و تایید پرداخت
                </h2>
              </div>
              <Button
                size="sm"
                variant="tertiary"
                onPress={() => updateCheckoutDraft({ step: "details" })}
                className="rounded-lg bg-background px-3.5 py-2 text-xs font-bold text-foreground"
              >
                ویرایش اطلاعات ارسال
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-[16px] bg-background p-3.5">
                <span className="text-muted">نام تحویل‌گیرنده: </span>
                <span className="font-bold text-foreground">
                  {effectiveRecipientName || "تکمیل نشده"}
                </span>
              </div>
              <div className="rounded-[16px] bg-background p-3.5">
                <span className="text-muted">شماره تماس: </span>
                <span
                  dir="ltr"
                  className="inline-block font-bold text-foreground tabular-nums"
                >
                  {formatIranPhone(profile.phone)}
                </span>
              </div>
              <div className="rounded-[16px] bg-background p-3.5 sm:col-span-2">
                <span className="text-muted">آدرس تحویل: </span>
                <span className="font-bold text-foreground">
                  {effectiveAddressSummary || "آدرسی انتخاب نشده است"}
                </span>
              </div>
              <div className="rounded-[16px] bg-background p-3.5 sm:col-span-2">
                <span className="text-muted">روش ارسال: </span>
                <span className="font-bold text-foreground">
                  {selectedShipping.title}
                </span>
              </div>
            </div>

            {!profile.fullName.trim() ? (
              <TextField
                name="checkout-payment-recipient"
                className="w-full space-y-1.5"
              >
                <Label className="text-xs font-bold text-foreground">
                  تکمیل نام و نام خانوادگی تحویل‌گیرنده
                </Label>
                <Input
                  variant="secondary"
                  placeholder="نام و نام خانوادگی خود را وارد کنید"
                  value={draft.guestRecipientName}
                  onChange={(e) =>
                    updateCheckoutDraft({ guestRecipientName: e.target.value })
                  }
                  className="w-full rounded-[16px]! bg-background px-4 text-sm text-foreground"
                />
              </TextField>
            ) : null}

            {!effectiveAddressSummary ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-background p-4">
                <p className="text-xs font-bold text-muted">
                  برای تکمیل سفارش، ابتدا آدرس تحویل خود را ثبت کنید.
                </p>
                <Button
                  size="sm"
                  variant="primary"
                  onPress={() => setShowNewAddress(true)}
                  className="rounded-lg px-3.5 py-2 text-xs font-bold"
                >
                  <MapPointAddIcon size={16} />
                  ثبت آدرس تحویل
                </Button>
              </div>
            ) : null}
          </section>
        ) : (
          <>
            <section className="space-y-5 rounded-3xl bg-default/60 p-5">
              <div className="space-y-3">
                <h2 className="text-base font-extrabold text-foreground">
                  اطلاعات کاربر
                </h2>

                {profile.fullName.trim() ? (
                  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                    <div className="rounded-[16px] bg-background p-3.5">
                      <span className="text-muted">نام تحویل‌گیرنده: </span>
                      <span className="font-bold text-foreground">
                        {profile.fullName}
                      </span>
                    </div>
                    <div className="rounded-[16px] bg-background p-3.5">
                      <span className="text-muted">شماره تماس: </span>
                      <span
                        dir="ltr"
                        className="inline-block font-bold text-foreground tabular-nums"
                      >
                        {formatIranPhone(profile.phone)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                    <TextField
                      name="checkout-recipient-name"
                      className="w-full space-y-1"
                    >
                      <Label className="text-xs font-bold text-foreground">
                        نام و نام خانوادگی تحویل‌گیرنده
                      </Label>
                      <Input
                        variant="secondary"
                        placeholder="مثلاً علی رضایی"
                        value={draft.guestRecipientName}
                        onChange={(e) =>
                          updateCheckoutDraft({
                            guestRecipientName: e.target.value,
                          })
                        }
                        className="w-full rounded-[16px]! bg-background px-4 text-sm text-foreground"
                      />
                    </TextField>
                    <div className="flex flex-col justify-center rounded-[16px] bg-background p-3.5">
                      <span className="text-muted">شماره موبایل تاییدشده</span>
                      <span
                        dir="ltr"
                        className="mt-1 inline-block text-right font-bold text-foreground tabular-nums"
                      >
                        {formatIranPhone(profile.phone)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-foreground">
                    انتخاب یا ثبت آدرس
                  </h2>
                  <Button
                    size="sm"
                    variant="primary"
                    onPress={() => setShowNewAddress(true)}
                    className="rounded-lg px-3.5 py-2 text-xs font-bold"
                  >
                    <MapPointAddIcon size={16} />
                    ثبت آدرس جدید
                  </Button>
                </div>

                {addresses.length > 0 ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {addresses.map((address) => {
                      const isSelected = address.id === selectedAddress?.id;
                      return (
                        <button
                          key={address.id}
                          type="button"
                          onClick={() => {
                            setSelectedAddressId(address.id);
                            toast.info("آدرس تحویل انتخاب شد", {
                              description: `${address.title} — ${address.city}`,
                            });
                          }}
                          className={`rounded-[16px] p-4 text-right transition-colors ${
                            isSelected
                              ? "bg-primary text-primary-foreground"
                              : "bg-background text-foreground hover:bg-default/30"
                          }`}
                        >
                          <p className="text-xs font-extrabold">
                            {address.title} — {address.city}
                          </p>
                          <p
                            className={`mt-1 text-[11px] ${
                              isSelected
                                ? "text-surface-secondary"
                                : "text-muted"
                            }`}
                          >
                            {address.fullAddress}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-[16px] bg-background p-4 text-xs text-muted">
                    هنوز آدرسی ثبت نکرده‌اید. برای ادامه، یک آدرس تحویل ثبت
                    کنید.
                  </div>
                )}
              </div>
            </section>

            <section className="space-y-3 rounded-3xl bg-default/60 p-5">
              <h2 className="text-base font-extrabold text-foreground">
                انتخاب روش ارسال
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {SHIPPING_METHODS.map((method) => {
                  const isSelected = method.id === draft.selectedShippingId;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() =>
                        updateCheckoutDraft({ selectedShippingId: method.id })
                      }
                      className={`flex flex-col justify-between gap-3 rounded-[16px] p-4 text-right transition-colors ${
                        isSelected
                          ? "bg-secondary text-secondary-foreground"
                          : "bg-background text-foreground hover:bg-default/30"
                      }`}
                    >
                      <div className="space-y-2">
                        <span
                          className={`inline-flex size-9 items-center justify-center rounded-lg ${
                            isSelected
                              ? "bg-white/12 text-secondary-foreground"
                              : "bg-primary/10 text-primary"
                          }`}
                        >
                          <ShippingMethodIcon methodId={method.id} />
                        </span>
                        <div className="space-y-1">
                          <p className="text-xs font-extrabold">
                            {method.title}
                          </p>
                          <p
                            className={`text-[11px] ${
                              isSelected
                                ? "text-surface-tertiary"
                                : "text-muted"
                            }`}
                          >
                            {method.subtitle}
                          </p>
                        </div>
                      </div>
                      <p
                        className={`text-xs font-black ${
                          isSelected
                            ? "text-secondary-foreground"
                            : "text-primary"
                        }`}
                      >
                        {method.cost === 0 ? (
                          "رایگان"
                        ) : (
                          <Price amount={method.cost} />
                        )}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-3 rounded-3xl bg-default/60 p-5">
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-[16px] bg-primary text-primary-foreground">
                  <NotesIcon size={16} />
                </span>
                <h2 className="text-base font-extrabold text-foreground">
                  توضیحات اضافه سفارش
                </h2>
              </div>

              <TextField name="checkout-notes" className="w-full space-y-1.5">
                <Label className="text-xs font-bold text-muted">
                  توضیحات تکمیلی برای پیک یا بسته‌بندی (اختیاری)
                </Label>
                <TextArea
                  variant="secondary"
                  rows={3}
                  placeholder="مثلاً پیش از رسیدن تماس بگیرید، زنگ واحد ۴، یا درخواست بسته‌بندی جداگانه لبنیات..."
                  value={draft.orderNotes}
                  onChange={(e) =>
                    updateCheckoutDraft({ orderNotes: e.target.value })
                  }
                  className="w-full rounded-[16px]! bg-background px-4 py-3 text-sm text-foreground placeholder:text-field-placeholder"
                />
              </TextField>
            </section>
          </>
        )}

        <BottomSheet
          isOpen={showNewAddress}
          onOpenChange={setShowNewAddress}
          title="ثبت آدرس جدید"
          description="موقعیت را روی نقشه انتخاب کنید یا نشانی دقیق تحویل را وارد نمایید."
          icon={<MapPointAddIcon size={17} />}
          size="md"
          fullHeight
          closeAriaLabel="بستن فرم آدرس"
          footer={
            <div className="flex w-full items-center gap-2">
              <Button
                size="md"
                variant="secondary"
                onPress={() => setShowNewAddress(false)}
                className="shrink-0 rounded-lg bg-foreground px-4 text-xs font-bold text-background hover:bg-foreground/90 sm:text-sm"
              >
                بازگشت
              </Button>
              <Button
                fullWidth
                size="md"
                variant="primary"
                onPress={handleAddAddress}
                className="rounded-lg text-xs font-bold sm:text-sm"
              >
                ذخیره و انتخاب آدرس
              </Button>
            </div>
          }
        >
          <div className="space-y-3">
            <AddressMapPicker
              onAddressResolved={({ city, fullAddress }) => {
                setNewCity(city);
                setNewFullAddress(fullAddress);
              }}
            />

            <div className="space-y-2.5 rounded-2xl bg-default/60 p-3">
              <div className="grid grid-cols-2 gap-2.5">
                <TextField
                  name="checkout-addr-title"
                  className="w-full space-y-1"
                >
                  <Label className="text-[11px] font-bold text-foreground sm:text-xs">
                    عنوان آدرس
                  </Label>
                  <Input
                    variant="secondary"
                    placeholder="مثلاً منزل"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full rounded-lg bg-background px-3 text-xs text-foreground sm:px-4 sm:text-sm"
                  />
                </TextField>
                <TextField
                  name="checkout-addr-city"
                  className="w-full space-y-1"
                >
                  <Label className="text-[11px] font-bold text-foreground sm:text-xs">
                    شهر و محله
                  </Label>
                  <Input
                    variant="secondary"
                    placeholder="مثلاً تهران"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="w-full rounded-lg bg-background px-3 text-xs text-foreground sm:px-4 sm:text-sm"
                  />
                </TextField>
              </div>
              <TextField
                name="checkout-addr-full"
                className="w-full space-y-1"
              >
                <Label className="text-[11px] font-bold text-foreground sm:text-xs">
                  نشانی کامل پستی
                </Label>
                <Input
                  variant="secondary"
                  placeholder="خیابان، کوچه، پلاک، واحد"
                  value={newFullAddress}
                  onChange={(e) => setNewFullAddress(e.target.value)}
                  className="w-full rounded-lg bg-background px-3 text-xs text-foreground sm:px-4 sm:text-sm"
                />
              </TextField>
            </div>
          </div>
        </BottomSheet>
      </div>

      <aside className="h-fit space-y-5 rounded-3xl bg-default/60 p-6 lg:sticky lg:top-24 lg:col-span-4 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
        <h2 className="text-lg font-black text-foreground">خلاصه سفارش</h2>

        <div className="space-y-2 text-xs">
          {cartItems.map((item) => {
            const variant = getVariantById(item.product, item.variantId);
            return (
              <div
                key={getCartLineKey(item.product.id, variant.id)}
                className="flex items-center justify-between rounded-lg bg-background px-3 py-2"
              >
                <span className="font-bold text-foreground">
                  {item.product.title}
                  {item.product.variants.length > 1
                    ? ` (${variant.label})`
                    : ""}{" "}
                  × {formatNumber(item.quantity)}
                </span>
                <span className="font-semibold text-foreground">
                  <Price
                    amount={Math.round(
                      variant.pricing.salePrice * item.quantity,
                    )}
                  />
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex gap-2">
          <Input
            variant="secondary"
            aria-label="کد تخفیف"
            placeholder="کد تخفیف (مثلاً MRO10)"
            value={draft.discountCode}
            onChange={(e) =>
              updateCheckoutDraft({ discountCode: e.target.value })
            }
            className="w-full rounded-lg bg-background px-4 text-xs text-foreground"
          />
          <Button
            variant="danger"
            onPress={handleApplyDiscount}
            className="shrink-0 rounded-lg px-4 text-xs font-bold"
          >
            اعمال
          </Button>
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-muted">
            <span>جمع کالاها</span>
            <Price amount={cartSubtotal} />
          </div>
          <div className="flex justify-between text-muted">
            <span>هزینه ارسال</span>
            <span>
              {selectedShipping.cost === 0 ? (
                "رایگان"
              ) : (
                <Price amount={selectedShipping.cost} />
              )}
            </span>
          </div>
          {draft.appliedDiscount > 0 ? (
            <div className="flex justify-between font-bold text-primary">
              <span>تخفیف</span>
              <Price amount={draft.appliedDiscount} prefix="- " />
            </div>
          ) : null}
          <div className="flex justify-between pt-2 text-sm text-foreground">
            <span className="font-bold">مبلغ نهایی</span>
            <span className="font-semibold">
              <Price amount={finalTotal} />
            </span>
          </div>
        </div>

        {step === "details" ? (
          <Button
            isDisabled={cartItems.length === 0 || isVerifyingSession}
            variant="primary"
            fullWidth
            onPress={handleProceedToPayment}
            className="rounded-lg py-3 text-sm font-bold"
          >
            {isVerifyingSession
              ? "در حال بررسی نشست کاربری..."
              : "ادامه به مرحله پرداخت"}
          </Button>
        ) : (
          <Button
            isDisabled={
              cartItems.length === 0 || isPlacingOrder || isVerifyingSession
            }
            variant="primary"
            fullWidth
            onPress={handleSubmitOrder}
            className="rounded-lg py-3 text-sm font-bold"
          >
            {isVerifyingSession
              ? "در حال بررسی اعتبار نشست..."
              : isPlacingOrder
                ? "در حال ثبت سفارش..."
                : "پرداخت و ثبت سفارش"}
          </Button>
        )}
      </aside>
    </div>
  );
}
