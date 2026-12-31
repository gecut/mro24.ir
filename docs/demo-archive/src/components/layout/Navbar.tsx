"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button, Input, Label, Sheet, TextField, toast } from "@heroui/react";
import {
  Book2Icon,
  CartLarge2Icon,
  CheckCircleIcon,
  CloseCircleIcon,
  HamburgerMenuIcon,
  Home2Icon,
  MapPointAddIcon,
  MapPointIcon,
  PhoneRoundedIcon,
  ShopIcon,
  UserRoundedIcon,
  WidgetIcon,
} from "@solar-icons/react/linear";
import { AddressMapPicker } from "@/components/features/address/AddressMapPicker";
import { FloatingBottomNav } from "@/components/layout/FloatingBottomNav";
import { LiveSearchBar } from "@/components/layout/LiveSearchBar";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { useStore } from "@/hooks/useStore";
import { formatNumber } from "@/lib/format";
import type { Product } from "@/types/product";

interface NavbarProps {
  products: Product[];
}

const NAV_LINKS = [
  { href: "/", label: "خانه", icon: <Home2Icon size={18} /> },
  { href: "/products", label: "محصولات", icon: <ShopIcon size={18} /> },
  { href: "/articles", label: "مقالات", icon: <Book2Icon size={18} /> },
  {
    href: "/contact",
    label: "تماس با ما",
    icon: <PhoneRoundedIcon size={18} />,
  },
];

export function Navbar({ products }: NavbarProps) {
  const pathname = usePathname();
  const {
    isAuthenticated,
    openAuthModal,
    logout,
    cartItems,
    cartCount,
    addresses,
    selectedAddress,
    setSelectedAddressId,
    addAddress,
    profile,
  } = useStore();
  const [locationOpen, setLocationOpen] = useState(false);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newFullAddress, setNewFullAddress] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const totalCartQuantity = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );
  const prevCartQuantityRef = useRef(totalCartQuantity);
  const cartButtonRef = useRef<HTMLAnchorElement>(null);
  const cartBadgeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const prevQuantity = prevCartQuantityRef.current;
    prevCartQuantityRef.current = totalCartQuantity;

    if (totalCartQuantity <= prevQuantity) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const buttonEl = cartButtonRef.current;
    if (buttonEl) {
      buttonEl.getAnimations().forEach((animation) => animation.cancel());
      buttonEl.animate(
        [
          { transform: "translateX(0) rotate(0deg) scale(1)" },
          {
            transform: "translateX(-3px) rotate(-8deg) scale(1.08)",
            offset: 0.16,
          },
          {
            transform: "translateX(3px) rotate(8deg) scale(1.08)",
            offset: 0.34,
          },
          {
            transform: "translateX(-2.5px) rotate(-5deg) scale(1.04)",
            offset: 0.54,
          },
          {
            transform: "translateX(2px) rotate(4deg) scale(1.02)",
            offset: 0.74,
          },
          {
            transform: "translateX(-1px) rotate(-2deg) scale(1)",
            offset: 0.88,
          },
          { transform: "translateX(0) rotate(0deg) scale(1)" },
        ],
        {
          duration: 460,
          easing: "cubic-bezier(0.36, 0.07, 0.19, 0.97)",
        },
      );
    }

    const badgeEl = cartBadgeRef.current;
    if (badgeEl) {
      badgeEl.getAnimations().forEach((animation) => animation.cancel());
      badgeEl.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.32)", offset: 0.35 },
          { transform: "scale(0.92)", offset: 0.72 },
          { transform: "scale(1)" },
        ],
        {
          duration: 360,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );
    }
  }, [totalCartQuantity]);

  const handleLocationOpenChange = (open: boolean) => {
    setLocationOpen(open);
    if (!open) {
      setIsAddingAddress(false);
    }
  };

  const handleSaveMapAddress = () => {
    if (!newCity.trim() || !newFullAddress.trim()) {
      toast.warning("لطفاً موقعیت روی نقشه یا نشانی کامل را وارد کنید.");
      return;
    }

    addAddress({
      title: newTitle.trim() || "آدرس جدید",
      recipientName: profile.fullName,
      phone: profile.phone,
      city: newCity.trim(),
      postalCode: "1111111111",
      fullAddress: newFullAddress.trim(),
      isDefault: false,
    });
    setNewTitle("");
    setNewCity("");
    setNewFullAddress("");
    setIsAddingAddress(false);
    setLocationOpen(false);
  };

  return (
    <>
      <header className="w-full bg-background px-4 pt-4 [--radius:0.75rem] [--radius-2xl:1.5rem] [--radius-field:0.75rem] [--radius-lg:0.75rem] [--radius-xl:0.875rem] sm:px-6 md:sticky md:top-0 md:z-40 md:py-3">
        <div className="mx-auto max-w-7xl rounded-2xl pb-1 pt-2 md:py-0">
          <div className="flex items-center justify-between gap-2.5 lg:gap-4">
            <div className="flex w-full min-w-0 items-center justify-between gap-2.5 md:w-auto md:shrink-0 md:justify-start">
              <Link
                href="/"
                aria-label="صفحه اصلی مستر اُ"
                className="flex min-h-11 w-full shrink-0 items-center justify-between gap-2.5 transition-opacity hover:opacity-85 md:w-auto md:justify-start"
              >
                <Image
                  src="/images/mro-logo.png"
                  alt="لوگوی مستر اُ"
                  width={44}
                  height={44}
                  priority
                  className="size-10 shrink-0 object-contain sm:size-11"
                />
                <div className="md:hidden flex flex-col items-end leading-none">
                  <span className="text-lg font-black text-primary -mb-1 sm:text-base">
                    Mr.O
                  </span>
                  <span className="text-sm font-black text-foreground sm:text-base">
                    HYPERMARKET
                  </span>
                </div>
              </Link>
            </div>

            <nav
              aria-label="منوی اصلی"
              className="hidden shrink-0 items-center gap-1 md:flex"
            >
              {NAV_LINKS.map((link) => {
                const isActive =
                  link.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`whitespace-nowrap rounded-lg px-2 py-2 text-xs font-bold transition-colors lg:px-3 lg:text-sm ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-default/60 hover:text-foreground"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="hidden min-w-0 flex-1 items-center gap-2 md:flex">
              <LiveSearchBar products={products} variant="header" />

              <button
                type="button"
                onClick={() => setLocationOpen(true)}
                aria-label={
                  selectedAddress
                    ? `انتخاب آدرس (${selectedAddress.city})`
                    : "انتخاب آدرس"
                }
                className="flex h-[46px] max-w-36 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-default/40 px-3 text-xs font-bold text-foreground transition-colors hover:bg-surface-secondary lg:max-w-48 lg:px-3.5"
              >
                <MapPointIcon size={18} className="shrink-0 text-primary" />
                <span className="truncate">
                  {selectedAddress ? selectedAddress.city : "انتخاب آدرس"}
                </span>
              </button>
            </div>

            <div className="hidden shrink-0 items-center gap-2 md:flex">
              {isAuthenticated ? (
                <>
                  <Link
                    href="/dashboard"
                    className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg bg-surface px-3 py-2.5 text-xs font-bold text-foreground transition-colors hover:bg-surface-secondary lg:px-4"
                  >
                    داشبورد
                  </Link>
                  <Link
                    href="/dashboard"
                    aria-label="حساب کاربری"
                    className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground transition-colors hover:bg-primary"
                  >
                    <UserRoundedIcon size={20} />
                  </Link>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      openAuthModal({
                        reason:
                          "برای مشاهده داشبورد کاربری، ابتدا وارد حساب خود شوید.",
                        redirectTo: "/dashboard",
                      })
                    }
                    className="inline-flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-lg bg-surface px-3 py-2.5 text-xs font-bold text-foreground transition-colors hover:bg-surface-secondary lg:px-4"
                  >
                    داشبورد
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal()}
                    aria-label="ورود به حساب کاربری"
                    className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-secondary text-secondary-foreground transition-colors hover:bg-primary"
                  >
                    <UserRoundedIcon size={20} />
                  </button>
                </>
              )}
              <Link
                ref={cartButtonRef}
                href="/cart"
                aria-label={
                  cartCount > 0
                    ? `مشاهده سبد خرید (${formatNumber(cartCount)} کالا)`
                    : "مشاهده سبد خرید"
                }
                className="relative flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-primary text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                <CartLarge2Icon size={20} />
                {cartCount > 0 ? (
                  <span
                    ref={cartBadgeRef}
                    className="pointer-events-none absolute -left-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[11px] font-black leading-none text-white"
                  >
                    {formatNumber(cartCount)}
                  </span>
                ) : null}
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="sticky top-0 z-40 w-full bg-background px-4 py-3 [--radius:0.75rem] [--radius-2xl:1.5rem] [--radius-field:0.75rem] [--radius-lg:0.75rem] [--radius-xl:0.875rem] sm:px-6 md:hidden">
        <div className="relative mx-auto flex max-w-7xl items-center gap-2.5">
          <Button
            type="button"
            aria-label="باز کردن منو"
            onClick={() => setMobileMenuOpen(true)}
            className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-default/40 text-foreground transition-colors hover:bg-surface-secondary md:hidden"
          >
            <HamburgerMenuIcon size={22} />
          </Button>

          <LiveSearchBar products={products} variant="header" />
        </div>
      </div>

      <FloatingBottomNav items={NAV_LINKS} />

      {/* منوی کشویی کناری در موبایل */}
      <Sheet
        isOpen={mobileMenuOpen}
        onOpenChange={setMobileMenuOpen}
        placement="right"
        isDismissable
      >
        <Sheet.Backdrop variant="blur">
          <Sheet.Content className="w-[min(19rem,74vw)]! max-w-[min(19rem,74vw)]! rounded-none!">
            <Sheet.Dialog
              dir="rtl"
              className="h-full w-full rounded-none! bg-background text-right text-foreground shadow-none"
            >
              <Sheet.Header className="px-5 pb-3 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href="/"
                    aria-label="صفحه اصلی مستر اُ"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-10 items-center transition-opacity hover:opacity-85"
                  >
                    <Image
                      src="/images/mro-logo.png"
                      alt="لوگوی مستر اُ"
                      width={40}
                      height={40}
                      className="size-10 shrink-0 object-contain"
                    />
                  </Link>
                  <Sheet.CloseTrigger
                    aria-label="بستن منو"
                    className="static! top-auto! right-auto! size-9 shrink-0 rounded-lg bg-surface p-2 text-muted hover:bg-surface-secondary hover:text-foreground"
                  >
                    <CloseCircleIcon size={20} />
                  </Sheet.CloseTrigger>
                </div>
              </Sheet.Header>

              <Sheet.Body className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-3 scrollbar-none">
                <LiveSearchBar
                  products={products}
                  variant="drawer"
                  placeholder="جستجوی محصول یا برند"
                  onNavigate={() => setMobileMenuOpen(false)}
                />

                <nav aria-label="منوی موبایل" className="space-y-2">
                  {NAV_LINKS.map((link) => {
                    const isActive =
                      link.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(link.href);
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex min-h-11 items-center gap-3 rounded-lg px-3.5 py-3 text-xs font-bold transition-colors sm:text-sm ${
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "bg-surface text-foreground hover:bg-surface-secondary"
                        }`}
                      >
                        {link.icon}
                        <span className="truncate">{link.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </Sheet.Body>

              <Sheet.Footer className="flex-col items-stretch gap-2.5 bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                <Link
                  href="/cart"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-11 w-full items-center justify-between rounded-lg bg-primary px-3.5 py-3 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-hover sm:text-sm"
                >
                  <span className="flex items-center gap-2">
                    <CartLarge2Icon size={18} />
                    <span>سبد خرید</span>
                  </span>
                  {cartCount > 0 ? (
                    <span className="rounded-lg bg-red-600 px-2.5 py-0.5 text-xs font-black text-white">
                      {formatNumber(cartCount)}
                    </span>
                  ) : null}
                </Link>

                <div className="grid grid-cols-2 gap-2">
                  {isAuthenticated ? (
                    <>
                      <Link
                        href="/dashboard"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-background px-3 py-2.5 text-xs font-bold text-foreground transition-colors hover:bg-surface-secondary"
                      >
                        <WidgetIcon size={16} />
                        <span>داشبورد</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          void logout();
                        }}
                        className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-secondary px-3 py-2.5 text-xs font-bold text-secondary-foreground transition-colors hover:bg-primary"
                      >
                        <UserRoundedIcon size={16} />
                        <span>خروج از حساب</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          openAuthModal({
                            reason:
                              "برای مشاهده داشبورد کاربری، ابتدا وارد حساب خود شوید.",
                            redirectTo: "/dashboard",
                          });
                        }}
                        className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-background px-3 py-2.5 text-xs font-bold text-foreground transition-colors hover:bg-surface-secondary"
                      >
                        <WidgetIcon size={16} />
                        <span>داشبورد</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          openAuthModal();
                        }}
                        className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-secondary px-3 py-2.5 text-xs font-bold text-secondary-foreground transition-colors hover:bg-primary"
                      >
                        <UserRoundedIcon size={16} />
                        <span>ورود / ثبت‌نام</span>
                      </button>
                    </>
                  )}
                </div>
              </Sheet.Footer>
            </Sheet.Dialog>
          </Sheet.Content>
        </Sheet.Backdrop>
      </Sheet>

      <BottomSheet
        isOpen={locationOpen}
        onOpenChange={handleLocationOpenChange}
        title={isAddingAddress ? "ثبت آدرس از روی نقشه" : "انتخاب آدرس تحویل"}
        description={
          isAddingAddress
            ? "پین را روی موقعیت دقیق قرار دهید تا نشانی به‌صورت خودکار دریافت شود."
            : "آدرس ارسال سفارش‌های هایپرمارکتی خود را انتخاب کنید."
        }
        icon={
          isAddingAddress ? (
            <MapPointAddIcon size={18} />
          ) : (
            <MapPointIcon size={18} />
          )
        }
        size={isAddingAddress ? "md" : "sm"}
        fullHeight={isAddingAddress}
        closeAriaLabel="بستن انتخابگر آدرس"
        footer={
          isAddingAddress ? (
            <div className="flex w-full items-center gap-2">
              <Button
                size="md"
                variant="secondary"
                onPress={() => setIsAddingAddress(false)}
                className="shrink-0 rounded-lg bg-foreground px-4 text-xs font-bold text-background hover:bg-foreground/90 sm:text-sm"
              >
                بازگشت
              </Button>
              <Button
                fullWidth
                size="md"
                variant="primary"
                onPress={handleSaveMapAddress}
                className="rounded-lg text-xs font-bold sm:text-sm"
              >
                ذخیره و انتخاب آدرس
              </Button>
            </div>
          ) : isAuthenticated ? (
            <div className="flex w-full flex-col gap-2">
              <Button
                fullWidth
                size="md"
                variant="primary"
                onPress={() => setIsAddingAddress(true)}
                className="rounded-lg text-xs font-bold"
              >
                <MapPointAddIcon size={16} />
                ثبت آدرس جدید روی نقشه
              </Button>
              <Link
                href="/dashboard"
                onClick={() => handleLocationOpenChange(false)}
                className="flex min-h-10 w-full items-center justify-center rounded-lg bg-default/40 px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-default/60"
              >
                مدیریت آدرس‌ها در داشبورد
              </Link>
            </div>
          ) : (
            <Button
              fullWidth
              size="md"
              variant="primary"
              onPress={() => {
                handleLocationOpenChange(false);
                openAuthModal({
                  reason:
                    "برای مشاهده و ثبت آدرس‌های تحویل، وارد حساب کاربری خود شوید.",
                });
              }}
              className="rounded-lg text-xs font-bold"
            >
              <UserRoundedIcon size={16} />
              ورود برای مدیریت آدرس‌ها
            </Button>
          )
        }
      >
        {isAddingAddress ? (
          <div className="space-y-3">
            <AddressMapPicker
              onAddressResolved={({ city, fullAddress }) => {
                setNewCity(city);
                setNewFullAddress(fullAddress);
              }}
            />

            <div className="space-y-2.5 rounded-2xl bg-default/60 p-3">
              <div className="grid grid-cols-2 gap-2.5">
                <TextField name="nav-addr-title" className="w-full space-y-1">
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
                <TextField name="nav-addr-city" className="w-full space-y-1">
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
              <TextField name="nav-addr-full" className="w-full space-y-1">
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
        ) : !isAuthenticated ? (
          <div className="rounded-xl bg-default/60 p-4 text-xs leading-relaxed text-muted">
            برای مشاهده، انتخاب و ثبت آدرس‌های تحویل، ابتدا وارد حساب کاربری خود
            شوید.
          </div>
        ) : addresses.length === 0 ? (
          <div className="rounded-xl bg-default/60 p-4 text-xs leading-relaxed text-muted">
            هنوز آدرسی ثبت نکرده‌اید. می‌توانید از دکمه زیر آدرس جدید اضافه کنید.
          </div>
        ) : (
          <div className="space-y-2">
            {addresses.map((addr) => {
              const isActive = addr.id === selectedAddress?.id;
              return (
                <button
                  key={addr.id}
                  type="button"
                  onClick={() => {
                    setSelectedAddressId(addr.id);
                    handleLocationOpenChange(false);
                    toast.success("آدرس تحویل انتخاب شد", {
                      description: `${addr.title} — ${addr.city}`,
                    });
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg p-3 text-right transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-default/60 text-foreground hover:bg-default/30"
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-black">
                      {addr.title} — {addr.city}
                    </p>
                    <p
                      className={`line-clamp-1 text-[11px] ${
                        isActive ? "text-primary-foreground/85" : "text-muted"
                      }`}
                    >
                      {addr.fullAddress}
                    </p>
                  </div>
                  {isActive ? (
                    <CheckCircleIcon
                      size={18}
                      className="shrink-0 text-primary-foreground"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </BottomSheet>
    </>
  );
}
