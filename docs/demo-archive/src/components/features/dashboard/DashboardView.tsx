"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Button,
  Chip,
  Input,
  Label,
  Tabs,
  TextArea,
  TextField,
  toast,
} from "@heroui/react";
import { StarIcon as StarBoldIcon } from "@solar-icons/react/bold";
import {
  Bag4Icon,
  ChatRoundDotsIcon,
  HeartIcon,
  MapPointAddIcon,
  MapPointIcon,
  Pen2Icon,
  StarIcon as StarLinearIcon,
  TrashBinTrashIcon,
  UserRoundedIcon,
  WidgetIcon,
} from "@solar-icons/react/linear";
import { AddressMapPicker } from "@/components/features/address/AddressMapPicker";
import { ProductCard } from "@/components/features/products/ProductCard";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Price } from "@/components/ui/Price";
import { useSetPasswordMutation } from "@/hooks/queries/useAuthQueries";
import { useAddOrderReviewMutation } from "@/hooks/queries/useStoreQueries";
import { useStore } from "@/hooks/useStore";
import { ApiError } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { MIN_PASSWORD_LENGTH, toPersianDigits } from "@/lib/phone";
import type { Order, OrderStatus } from "@/types/order";
import type { Product } from "@/types/product";
import type { Address } from "@/types/user";

interface DashboardViewProps {
  allProducts: Product[];
}

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: "در انتظار پرداخت",
  registered: "ثبت‌شده",
  preparing: "در حال آماده‌سازی",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده",
};

const ORDER_STATUS_CHIP_CLASSES: Record<OrderStatus, string> = {
  pending_payment: "bg-default/30! text-foreground!",
  registered: "bg-primary! text-primary-foreground!",
  preparing: "bg-amber-400! text-zinc-950!",
  shipped: "bg-primary! text-primary-foreground!",
  delivered: "bg-primary! text-primary-foreground!",
  cancelled: "bg-red-600! text-white!",
};

type OrderFilter = "all" | "confirmed" | "unconfirmed" | OrderStatus;

const DASHBOARD_TABS = [
  {
    id: "overview",
    label: "شماتیک کلی",
    icon: <WidgetIcon size={16} className="shrink-0" />,
  },
  {
    id: "orders",
    label: "سفارشات انجام شده",
    icon: <Bag4Icon size={16} className="shrink-0" />,
  },
  {
    id: "wishlist",
    label: "علاقه‌مندی‌ها",
    icon: <HeartIcon size={16} className="shrink-0" />,
  },
  {
    id: "addresses",
    label: "آدرس‌های من",
    icon: <MapPointIcon size={16} className="shrink-0" />,
  },
  {
    id: "profile",
    label: "پروفایل کاربر",
    icon: <UserRoundedIcon size={16} className="shrink-0" />,
  },
] as const;

export function DashboardView({ allProducts }: DashboardViewProps) {
  const {
    authUser,
    isAuthenticated,
    openAuthModal,
    logout,
    isLoggingOut,
    profile,
    updateProfile,
    addresses,
    selectedAddress,
    setSelectedAddressId,
    addAddress,
    updateAddress,
    deleteAddress,
    orders,
    wishlistIds,
  } = useStore();
  const setPasswordMutation = useSetPasswordMutation();
  const addOrderReviewMutation = useAddOrderReviewMutation();

  const [reviewOrder, setReviewOrder] = useState<Order | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  const [selectedTab, setSelectedTab] = useState("overview");
  const [profileDraft, setProfileDraft] = useState<{
    fullName?: string;
    phone?: string;
    email?: string;
  }>({});
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const fullName = profileDraft.fullName ?? profile.fullName;
  const phone = profileDraft.phone ?? profile.phone;
  const email = profileDraft.email ?? profile.email ?? "";

  const [isAddressSheetOpen, setIsAddressSheetOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newFullAddress, setNewFullAddress] = useState("");
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);

  const [orderFilter, setOrderFilter] = useState<OrderFilter>("all");
  const [expandedOrderIds, setExpandedOrderIds] = useState<string[]>(() =>
    orders[0]?.id ? [orders[0].id] : [],
  );

  const toggleOrderDetails = (orderId: string) => {
    setExpandedOrderIds((prev) =>
      prev.includes(orderId)
        ? prev.filter((id) => id !== orderId)
        : [...prev, orderId],
    );
  };

  const openOrderReviewSheet = (order: Order) => {
    if (!isAuthenticated) {
      openAuthModal({
        reason: "برای ثبت نظر روی سفارش، ابتدا وارد حساب کاربری خود شوید.",
        onAuthenticated: () => {
          setReviewOrder(order);
          setReviewRating(5);
          setReviewComment("");
        },
      });
      return;
    }
    setReviewOrder(order);
    setReviewRating(5);
    setReviewComment("");
  };

  const handleSubmitOrderReview = async () => {
    if (!reviewOrder || addOrderReviewMutation.isPending) return;
    if (!reviewComment.trim()) {
      toast.warning("لطفاً متن نظر خود را بنویسید.");
      return;
    }

    try {
      await addOrderReviewMutation.mutateAsync({
        orderId: reviewOrder.id,
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      setExpandedOrderIds((prev) =>
        prev.includes(reviewOrder.id) ? prev : [...prev, reviewOrder.id],
      );
      setReviewOrder(null);
      setReviewComment("");
      setReviewRating(5);
      toast.success("نظر شما برای این سفارش ثبت شد");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        const target = reviewOrder;
        setReviewOrder(null);
        openAuthModal({
          reason:
            error.message ||
            "نشست شما منقضی شده است. برای ثبت نظر دوباره وارد شوید.",
          onAuthenticated: () => {
            setReviewOrder(target);
          },
        });
        return;
      }
      toast.danger("ثبت نظر ناموفق بود", {
        description:
          error instanceof ApiError ? error.message : "لطفاً دوباره تلاش کنید.",
      });
    }
  };

  const wishlistProducts = useMemo(
    () => allProducts.filter((p) => wishlistIds.includes(p.id)),
    [allProducts, wishlistIds],
  );

  const recentConfirmedOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          order.status !== "cancelled" &&
          (order.isConfirmed || order.status === "registered"),
      ),
    [orders],
  );

  const filteredOrders = useMemo(() => {
    if (orderFilter === "confirmed") {
      return orders.filter((order) => order.isConfirmed);
    }
    if (orderFilter === "unconfirmed") {
      return orders.filter((order) => !order.isConfirmed);
    }
    if (orderFilter !== "all") {
      return orders.filter((order) => order.status === orderFilter);
    }
    return orders;
  }, [orders, orderFilter]);

  const handleSaveProfile = async () => {
    const trimmedPhone = phone.trim();
    if (!trimmedPhone) {
      toast.warning("لطفاً شماره موبایل معتبر وارد کنید.");
      return;
    }
    try {
      await updateProfile({
        ...profile,
        fullName: fullName.trim(),
        phone: trimmedPhone,
        email: email.trim(),
      });
      setProfileDraft({});
      toast.success("اطلاعات پروفایل با موفقیت ذخیره شد");
    } catch (error) {
      toast.danger("ذخیره پروفایل ناموفق بود", {
        description:
          error instanceof ApiError ? error.message : "لطفاً دوباره تلاش کنید.",
      });
    }
  };

  const handleSavePassword = async () => {
    if (newPassword.trim().length < MIN_PASSWORD_LENGTH) {
      toast.warning(
        `رمز عبور باید حداقل ${toPersianDigits(String(MIN_PASSWORD_LENGTH))} کاراکتر باشد.`,
      );
      return;
    }
    try {
      await setPasswordMutation.mutateAsync({
        newPassword: newPassword.trim(),
        currentPassword: authUser?.hasPassword ? currentPassword : undefined,
      });
      setCurrentPassword("");
      setNewPassword("");
      toast.success("رمز عبور حساب کاربری ذخیره شد");
    } catch (error) {
      toast.danger("ذخیره رمز عبور ناموفق بود", {
        description:
          error instanceof ApiError ? error.message : "لطفاً دوباره تلاش کنید.",
      });
    }
  };

  const handleSelectAddress = (address: Address) => {
    if (address.id === selectedAddress?.id) return;
    setSelectedAddressId(address.id);
    toast.success("آدرس پیش‌فرض تحویل تغییر کرد", {
      description: `${address.title} — ${address.city}`,
    });
  };

  const handleSaveAddress = () => {
    if (!newTitle.trim() || !newCity.trim() || !newFullAddress.trim()) {
      toast.warning("لطفاً عنوان، شهر و نشانی کامل را وارد کنید.");
      return;
    }

    if (editingAddressId) {
      const target = addresses.find((a) => a.id === editingAddressId);
      if (target) {
        updateAddress({
          ...target,
          title: newTitle.trim(),
          city: newCity.trim(),
          fullAddress: newFullAddress.trim(),
        });
      }
      setEditingAddressId(null);
    } else {
      addAddress({
        title: newTitle.trim(),
        recipientName: profile.fullName,
        phone: profile.phone,
        city: newCity.trim(),
        postalCode: "1111111111",
        fullAddress: newFullAddress.trim(),
        isDefault: addresses.length === 0,
      });
    }

    setNewTitle("");
    setNewCity("");
    setNewFullAddress("");
    setIsAddressSheetOpen(false);
  };

  const openNewAddressSheet = () => {
    setEditingAddressId(null);
    setNewTitle("");
    setNewCity("");
    setNewFullAddress("");
    setIsAddressSheetOpen(true);
  };

  const startEditAddress = (address: Address) => {
    setEditingAddressId(address.id);
    setNewTitle(address.title);
    setNewCity(address.city);
    setNewFullAddress(address.fullAddress);
    setIsAddressSheetOpen(true);
  };

  return (
    <>
      <Tabs
        orientation="horizontal"
        selectedKey={selectedTab}
        onSelectionChange={(key) => setSelectedTab(String(key))}
        className="w-full flex-col gap-6"
      >
        <div className="w-full overflow-x-auto rounded-2xl bg-default/60 p-2 scrollbar-none [--radius-2xl:1.5rem] [--radius-xl:0.875rem] sm:p-2.5 md:overflow-visible">
          <Tabs.List
            aria-label="بخش‌های داشبورد کاربری"
            className="flex w-max min-w-full flex-row items-center gap-1.5 bg-transparent p-0 sm:gap-2 md:flex md:w-full"
          >
            {DASHBOARD_TABS.map((tab) => (
              <Tabs.Tab
                key={tab.id}
                id={tab.id}
                className="flex h-auto min-h-11 w-auto shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[16px] px-4 py-2.5 text-xs font-bold text-foreground transition-colors hover:bg-default/30 data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground data-[selected=true]:hover:bg-primary sm:rounded-[14px] md:flex-1 md:px-2.5 lg:px-3 xl:px-4 xl:text-sm"
              >
                {tab.icon}
                <span>{tab.label}</span>
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </div>

        <div className="w-full">
          {/* ۱- شماتیک کلی */}
          <Tabs.Panel id="overview" className="mt-0 min-w-0 w-full p-0">
            <div className="space-y-6">
              <div className="flex items-stretch gap-3 text-center sm:gap-4">
                <div className="flex-1 rounded-3xl bg-secondary p-5 text-secondary-foreground sm:p-6">
                  <p className="text-[11px] font-bold text-surface-tertiary sm:text-xs">
                    کل سفارش‌ها
                  </p>
                  <p className="mt-2 text-xl font-black sm:text-3xl">
                    {formatNumber(orders.length)} سفارش
                  </p>
                </div>
                <div className="flex-1 rounded-3xl bg-default/60 p-5 sm:p-6">
                  <p className="text-[11px] font-bold text-muted sm:text-xs">
                    آدرس‌های ثبت‌شده
                  </p>
                  <p className="mt-2 text-xl font-black text-primary sm:text-3xl">
                    {formatNumber(addresses.length)} آدرس
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="space-y-3 rounded-3xl bg-default/60 p-5 sm:p-6">
                  <h2 className="text-base font-extrabold text-foreground">
                    خلاصه آخرین سفارش‌ها
                  </h2>
                  {recentConfirmedOrders.length > 0 ? (
                    <div className="space-y-2.5">
                      {recentConfirmedOrders.slice(0, 3).map((order) => (
                        <div
                          key={order.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-background p-4 text-xs sm:rounded-lg"
                        >
                          <div>
                            <p className="font-extrabold text-foreground">
                              {order.orderNumber}
                            </p>
                            <p className="text-muted">{order.createdAt}</p>
                          </div>
                          <Chip
                            size="sm"
                            variant="primary"
                            className={`rounded-lg px-3 py-1 text-xs font-bold ${ORDER_STATUS_CHIP_CLASSES[order.status]}`}
                          >
                            {ORDER_STATUS_LABELS[order.status]}
                          </Chip>
                          <span className="text-[11px] font-semibold text-foreground">
                            <Price amount={order.totalAmount} />
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted">
                      سفارش ثبت‌شده یا تأییدشده‌ای یافت نشد.
                    </p>
                  )}
                </div>

                <div className="rounded-3xl bg-default/60 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-base font-extrabold text-foreground">
                      آدرس‌های تحویل ثبت‌شده
                    </h2>
                    <Button
                      size="sm"
                      variant="primary"
                      onPress={() => setSelectedTab("addresses")}
                      className="rounded-lg px-4 text-xs font-bold"
                    >
                      <MapPointIcon size={15} />
                      مدیریت آدرس‌ها
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 gap-3.5">
                    {addresses.map((address) => {
                      const isSelected = address.id === selectedAddress?.id;
                      return (
                        <button
                          key={address.id}
                          type="button"
                          onClick={() => handleSelectAddress(address)}
                          aria-pressed={isSelected}
                          className={`w-full cursor-pointer space-y-1.5 rounded-[16px] bg-background p-4 text-right transition-all duration-300 ease-out sm:rounded-lg ${
                            isSelected
                              ? "scale-[1.008] ring-2 ring-primary"
                              : "hover:bg-background/80"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-foreground">
                              {address.title} — {address.city}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-muted">
                            {address.fullAddress}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </Tabs.Panel>

          {/* ۲- سفارشات انجام شده */}
          <Tabs.Panel id="orders" className="mt-0 min-w-0 w-full p-0">
            <div className="space-y-4">
              <div className="flex flex-nowrap items-center gap-2 overflow-x-auto rounded-2xl bg-default/60 p-3 scrollbar-none">
                {(
                  [
                    { id: "all", label: "همه" },
                    { id: "confirmed", label: "تأییدشده" },
                    { id: "unconfirmed", label: "تأییدنشده" },
                    { id: "pending_payment", label: "در انتظار پرداخت" },
                    { id: "preparing", label: "در حال آماده‌سازی" },
                    { id: "delivered", label: "تحویل‌شده" },
                  ] as { id: OrderFilter; label: string }[]
                ).map((filterOption) => (
                  <Button
                    key={filterOption.id}
                    size="sm"
                    variant={
                      orderFilter === filterOption.id ? "primary" : "tertiary"
                    }
                    onPress={() => setOrderFilter(filterOption.id)}
                    className={`shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold ${
                      orderFilter === filterOption.id
                        ? ""
                        : "bg-background text-foreground"
                    }`}
                  >
                    {filterOption.label}
                  </Button>
                ))}
              </div>

              <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 md:gap-4">
                {filteredOrders.map((order) => {
                  const isExpanded = expandedOrderIds.includes(order.id);
                  return (
                    <div
                      key={order.id}
                      className="flex flex-col rounded-3xl bg-default/60 p-6"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-extrabold text-foreground">
                              سفارش {order.orderNumber}
                            </span>
                            <span className="text-xs text-muted">
                              {order.createdAt}
                            </span>
                          </div>

                          <Chip
                            size="sm"
                            variant="primary"
                            className={`rounded-lg px-3 py-1 text-xs font-bold ${ORDER_STATUS_CHIP_CLASSES[order.status]}`}
                          >
                            {ORDER_STATUS_LABELS[order.status]}
                          </Chip>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                          <span>روش ارسال: {order.shippingMethod}</span>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground">
                            مبلغ کل: <Price amount={order.totalAmount} />
                          </span>
                        </div>
                      </div>

                      <div
                        aria-hidden={!isExpanded}
                        className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isExpanded
                            ? "mt-3 grid-rows-[1fr] opacity-100"
                            : "pointer-events-none mt-0 grid-rows-[0fr] opacity-0"
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="space-y-3 rounded-lg bg-background p-4 text-xs">
                            <div className="flex items-center justify-between border-b border-dashed border-zinc-300 pb-2">
                              <p className="font-extrabold text-foreground">
                                فاکتور سفارش
                              </p>
                              <span className="text-[11px] font-bold text-muted">
                                {order.orderNumber}
                              </span>
                            </div>

                            <div className="space-y-2.5">
                              {order.items.map((item) => (
                                <div
                                  key={`${item.productId}-${item.variantId}`}
                                  className="flex items-baseline gap-2 text-muted"
                                >
                                  <span className="shrink-0 text-foreground">
                                    {item.title}
                                    {item.variantLabel
                                      ? ` (${item.variantLabel})`
                                      : ""}{" "}
                                    × {formatNumber(item.quantity)}
                                  </span>
                                  <span
                                    aria-hidden="true"
                                    className="mb-1 min-w-4 flex-1 border-b border-dotted border-zinc-300"
                                  />
                                  <span className="shrink-0 font-bold text-foreground">
                                    <Price
                                      amount={Math.round(
                                        item.unitPrice * item.quantity,
                                      )}
                                    />
                                  </span>
                                </div>
                              ))}

                              <div className="flex items-baseline gap-2 text-muted">
                                <span className="shrink-0">هزینه ارسال</span>
                                <span
                                  aria-hidden="true"
                                  className="mb-1 min-w-4 flex-1 border-b border-dotted border-zinc-300"
                                />
                                <span className="shrink-0 font-semibold text-foreground">
                                  {order.shippingCost === 0 ? (
                                    "رایگان"
                                  ) : (
                                    <Price amount={order.shippingCost} />
                                  )}
                                </span>
                              </div>
                            </div>

                            <p className="text-[11px] leading-relaxed text-muted">
                              آدرس تحویل: {order.addressSummary}
                            </p>

                            <div className="flex items-baseline gap-2 border-t border-dashed border-zinc-300 pt-2.5">
                              <span className="shrink-0 font-extrabold text-foreground">
                                جمع کل فاکتور
                              </span>
                              <span
                                aria-hidden="true"
                                className="mb-1 min-w-4 flex-1 border-b border-dotted border-zinc-300"
                              />
                              <span className="shrink-0 text-sm font-black text-primary">
                                <Price amount={order.totalAmount} />
                              </span>
                            </div>

                            <div className="space-y-2 border-t border-dashed border-zinc-300 pt-3">
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-extrabold text-foreground">
                                  نظرات ثبت‌شده برای این سفارش
                                </p>
                                {order.reviews && order.reviews.length > 0 ? (
                                  <span className="text-[11px] font-bold text-primary">
                                    {formatNumber(order.reviews.length)} نظر
                                  </span>
                                ) : null}
                              </div>

                              {order.reviews && order.reviews.length > 0 ? (
                                <div className="space-y-2">
                                  {order.reviews.map((review) => (
                                    <div
                                      key={review.id}
                                      className="space-y-1.5 rounded-lg bg-default/60 p-3"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-0.5">
                                          {[1, 2, 3, 4, 5].map((star) =>
                                            star <= review.rating ? (
                                              <StarBoldIcon
                                                key={star}
                                                size={14}
                                                className="text-primary"
                                              />
                                            ) : (
                                              <StarLinearIcon
                                                key={star}
                                                size={14}
                                                className="text-muted/50"
                                              />
                                            ),
                                          )}
                                        </div>
                                        <span className="text-[10px] font-bold text-muted">
                                          {review.createdAt}
                                        </span>
                                      </div>
                                      <p className="text-xs leading-relaxed text-foreground">
                                        {review.comment}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-[11px] text-muted">
                                  هنوز نظری برای این سفارش ثبت نشده است.
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <Button
                          fullWidth
                          size="sm"
                          variant={isExpanded ? "primary" : "tertiary"}
                          onPress={() => toggleOrderDetails(order.id)}
                          className={`w-full rounded-lg px-3 py-1.5 text-xs font-bold ${
                            isExpanded ? "" : "bg-background text-foreground"
                          }`}
                        >
                          {isExpanded ? "بستن جزئیات" : "جزئیات سفارش"}
                        </Button>

                        <Button
                          fullWidth
                          size="sm"
                          variant="secondary"
                          onPress={() => openOrderReviewSheet(order)}
                          className="w-full rounded-lg px-3 py-1.5 text-xs font-bold"
                        >
                          <ChatRoundDotsIcon size={15} />
                          ارسال نظر
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Tabs.Panel>

          {/* ۳- علاقه‌مندی‌ها */}
          <Tabs.Panel id="wishlist" className="mt-0 min-w-0 w-full p-0">
            {wishlistProducts.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                {wishlistProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    showWishlistToggle
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl bg-default/60 p-8 text-right text-sm text-muted">
                <p>فهرست علاقه‌مندی‌های شما خالی است.</p>
                <Link
                  href="/products"
                  className="inline-block rounded-lg bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
                >
                  مشاهده محصولات فروشگاه
                </Link>
              </div>
            )}
          </Tabs.Panel>

          {/* ۴- آدرس‌های من */}
          <Tabs.Panel id="addresses" className="mt-0 min-w-0 w-full p-0">
            <div className="space-y-4 rounded-3xl bg-default/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 ">
                  <h2 className="text-lg font-black text-foreground">
                    آدرس‌های من
                  </h2>
                  <p className="text-xs text-muted">
                    آدرس پیش‌فرض تحویل سفارش را انتخاب، ویرایش یا آدرس جدید
                    اضافه کنید.
                  </p>
                </div>
                <Button
                  variant="primary"
                  onPress={openNewAddressSheet}
                  className="w-full rounded-lg px-4 text-xs font-bold sm:w-auto"
                >
                  <MapPointAddIcon size={16} />
                  افزودن آدرس جدید
                </Button>
              </div>

              {addresses.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {addresses.map((address) => {
                    const isSelected = address.id === selectedAddress?.id;
                    return (
                      <div
                        key={address.id}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isSelected}
                        onClick={() => handleSelectAddress(address)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleSelectAddress(address);
                          }
                        }}
                        className={`flex cursor-pointer flex-col justify-between gap-4 rounded-[20px] bg-background p-3 transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                          isSelected
                            ? "scale-[1.008] ring-2 ring-primary"
                            : "hover:bg-background/80"
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-extrabold text-foreground">
                                {address.title}
                              </span>
                              <Chip
                                size="sm"
                                color="default"
                                className="rounded-[8px] bg-default/30 px-2 py-0.5 text-xs font-bold text-foreground"
                              >
                                {address.city}
                              </Chip>
                            </div>
                          </div>
                          <p className="text-xs leading-relaxed text-muted">
                            {address.fullAddress}
                          </p>
                        </div>

                        <div
                          className="grid w-full grid-cols-2 gap-2"
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => e.stopPropagation()}
                        >
                          <Button
                            size="sm"
                            variant="tertiary"
                            onPress={() => startEditAddress(address)}
                            className="w-full rounded-[8px]! px-3 py-1.5 text-xs font-bold text-foreground"
                          >
                            <Pen2Icon size={14} />
                            ویرایش
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onPress={() => deleteAddress(address.id)}
                            className="w-full rounded-[8px]! px-3 py-1.5 text-xs font-bold"
                          >
                            <TrashBinTrashIcon size={14} />
                            حذف
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-[20px] bg-background p-8 text-right text-sm text-muted">
                  هنوز آدرسی ثبت نشده است.
                </div>
              )}
            </div>
          </Tabs.Panel>

          {/* ۵- پروفایل کاربر */}
          <Tabs.Panel id="profile" className="mt-0 min-w-0 w-full p-0">
            <div className="space-y-4 rounded-3xl bg-default/60 p-6">
              <h2 className="text-lg font-black text-foreground">
                اطلاعات پروفایل
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <TextField name="profile-fullname" className="w-full space-y-1">
                  <Label className="text-xs font-bold text-muted">
                    نام و نام خانوادگی
                  </Label>
                  <Input
                    variant="secondary"
                    value={fullName}
                    onChange={(e) =>
                      setProfileDraft((prev) => ({
                        ...prev,
                        fullName: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg bg-background px-4 text-sm text-foreground"
                  />
                </TextField>

                <TextField name="profile-phone" className="w-full space-y-1">
                  <Label className="text-xs font-bold text-muted">
                    شماره موبایل
                  </Label>
                  <Input
                    variant="secondary"
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) =>
                      setProfileDraft((prev) => ({
                        ...prev,
                        phone: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg bg-background px-4 text-sm text-foreground"
                  />
                </TextField>

                <TextField name="profile-email" className="w-full space-y-1">
                  <Label className="text-xs font-bold text-muted">ایمیل</Label>
                  <Input
                    variant="secondary"
                    value={email}
                    onChange={(e) =>
                      setProfileDraft((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg bg-background px-4 text-sm text-foreground"
                  />
                </TextField>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="primary"
                  onPress={handleSaveProfile}
                  className="w-full rounded-lg px-5 py-2.5 text-sm font-bold sm:w-auto"
                >
                  ذخیره تغییرات پروفایل
                </Button>

                <Button
                  variant="danger"
                  isDisabled={isLoggingOut}
                  onPress={() => void logout()}
                  className="w-full rounded-lg px-5 py-2.5 text-sm font-bold sm:w-auto"
                >
                  {isLoggingOut ? "در حال خروج..." : "خروج از حساب کاربری"}
                </Button>
              </div>
            </div>

            <div className="mt-4 space-y-4 rounded-3xl bg-default/60 p-6">
              <h2 className="text-lg font-black text-foreground">
                {authUser?.hasPassword
                  ? "تغییر رمز عبور"
                  : "تعیین رمز عبور (اختیاری)"}
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {authUser?.hasPassword ? (
                  <TextField
                    name="profile-current-password"
                    className="w-full space-y-1"
                  >
                    <Label className="text-xs font-bold text-muted">
                      رمز عبور فعلی
                    </Label>
                    <Input
                      type="password"
                      dir="ltr"
                      variant="secondary"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full rounded-lg bg-background px-4 text-left text-sm text-foreground"
                    />
                  </TextField>
                ) : null}

                <TextField
                  name="profile-new-password"
                  className="w-full space-y-1"
                >
                  <Label className="text-xs font-bold text-muted">
                    رمز عبور جدید
                  </Label>
                  <Input
                    type="password"
                    dir="ltr"
                    variant="secondary"
                    placeholder="حداقل ۶ کاراکتر"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-lg bg-background px-4 text-left text-sm text-foreground placeholder:text-right"
                  />
                </TextField>
              </div>

              <Button
                variant="secondary"
                isDisabled={setPasswordMutation.isPending}
                onPress={handleSavePassword}
                className="w-full rounded-lg px-5 py-2.5 text-sm font-bold sm:w-auto"
              >
                {setPasswordMutation.isPending
                  ? "در حال ذخیره..."
                  : authUser?.hasPassword
                    ? "به‌روزرسانی رمز عبور"
                    : "ثبت رمز عبور"}
              </Button>
            </div>
          </Tabs.Panel>
        </div>
      </Tabs>

      <BottomSheet
        isOpen={isAddressSheetOpen}
        onOpenChange={setIsAddressSheetOpen}
        title={editingAddressId ? "ویرایش آدرس انتخاب‌شده" : "افزودن آدرس جدید"}
        description="موقعیت را روی نقشه انتخاب کنید یا نشانی دقیق تحویل سفارش را وارد نمایید."
        icon={<MapPointAddIcon size={17} />}
        size="md"
        fullHeight
        closeAriaLabel="بستن فرم آدرس"
        footer={
          <div className="flex w-full items-center gap-2">
            <Button
              size="md"
              variant="secondary"
              onPress={() => setIsAddressSheetOpen(false)}
              className="shrink-0 rounded-lg bg-foreground px-4 text-xs font-bold text-background hover:bg-foreground/90 sm:text-sm"
            >
              بازگشت
            </Button>
            <Button
              fullWidth
              size="md"
              variant="primary"
              onPress={handleSaveAddress}
              className="rounded-lg text-xs font-bold sm:text-sm"
            >
              {editingAddressId ? "به‌روزرسانی آدرس" : "ذخیره آدرس جدید"}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <AddressMapPicker
            autoResolveInitial={!editingAddressId}
            onAddressResolved={({ city, fullAddress }) => {
              setNewCity(city);
              setNewFullAddress(fullAddress);
            }}
          />

          <div className="space-y-2.5 rounded-2xl bg-default/60 p-3">
            <div className="grid grid-cols-2 gap-2.5">
              <TextField name="dash-addr-title" className="w-full space-y-1">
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
              <TextField name="dash-addr-city" className="w-full space-y-1">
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
            <TextField name="dash-addr-full" className="w-full space-y-1">
              <Label className="text-[11px] font-bold text-foreground sm:text-xs">
                نشانی کامل پستی
              </Label>
              <Input
                variant="secondary"
                placeholder="نشانی کامل پستی"
                value={newFullAddress}
                onChange={(e) => setNewFullAddress(e.target.value)}
                className="w-full rounded-lg bg-background px-3 text-xs text-foreground sm:px-4 sm:text-sm"
              />
            </TextField>
          </div>
        </div>
      </BottomSheet>

      <BottomSheet
        isOpen={Boolean(reviewOrder)}
        onOpenChange={(open) => {
          if (!open) setReviewOrder(null);
        }}
        title={
          reviewOrder
            ? `ثبت نظر برای سفارش ${reviewOrder.orderNumber}`
            : "ثبت نظر برای سفارش"
        }
        description="تجربه خود از کیفیت کالاها، بسته‌بندی و سرعت ارسال این سفارش را ثبت کنید."
        icon={<ChatRoundDotsIcon size={17} />}
        size="sm"
        fullHeight
        closeAriaLabel="بستن فرم ثبت نظر"
        footer={
          <div className="flex w-full items-center gap-2">
            <Button
              size="md"
              variant="secondary"
              onPress={() => setReviewOrder(null)}
              className="shrink-0 rounded-lg bg-foreground px-4 text-xs font-bold text-background hover:bg-foreground/90 sm:text-sm"
            >
              انصراف
            </Button>
            <Button
              fullWidth
              size="md"
              variant="primary"
              isDisabled={addOrderReviewMutation.isPending}
              onPress={handleSubmitOrderReview}
              className="rounded-lg text-xs font-bold sm:text-sm"
            >
              {addOrderReviewMutation.isPending ? "در حال ثبت..." : "ثبت نظر"}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs font-bold text-foreground">
              امتیاز شما به این سفارش
            </span>
            <div
              aria-label="امتیاز سفارش از ۱ تا ۵"
              className="flex items-center gap-1"
            >
              {[1, 2, 3, 4, 5].map((value) => {
                const isSelected = value <= reviewRating;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-label={`${formatNumber(value)} ستاره`}
                    onClick={() => setReviewRating(value)}
                    className="flex size-10 cursor-pointer items-center justify-center bg-transparent p-0 transition-transform hover:scale-110 active:scale-95"
                  >
                    {isSelected ? (
                      <StarBoldIcon size={26} className="text-primary" />
                    ) : (
                      <StarLinearIcon
                        size={26}
                        className="text-muted/60 hover:text-primary"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <TextField name="order-review-comment" className="w-full space-y-1.5">
            <Label className="text-xs font-bold text-foreground">
              متن نظر شما
            </Label>
            <TextArea
              variant="secondary"
              rows={4}
              placeholder="تجربه خرید، تازگی محصولات و نحوه تحویل این سفارش را بنویسید"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full rounded-lg bg-surface px-4 py-3 text-sm text-foreground placeholder:text-field-placeholder"
            />
          </TextField>
        </div>
      </BottomSheet>
    </>
  );
}
