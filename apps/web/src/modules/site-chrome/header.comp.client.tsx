"use client";

import { Button } from "@heroui/react";
import { shopIdentity } from "@repo/contracts/shop-identity";
import { CartLarge2 } from "@solar-icons/react-perf/category/shopping/Linear";
import { HamburgerMenu } from "@solar-icons/react-perf/category/ui/Linear";
import { UserRounded } from "@solar-icons/react-perf/category/users/Linear";
import Image from "next/image";
import Link from "next/link";

import { DeferredDeliveryAddressSheet, DeliveryAddressButton, deliveryAddressOverlay } from "@/modules/account/client";
import { useDeliveryAddress } from "@/modules/account/features";
import { useCart } from "@/modules/carts/features";
import { LiveSearchBar } from "@/modules/search/client";
import { BRAND_NAME, brandAssets, formatNumber } from "@/shared/lib";
import { LatePart, PathnameBoundary, preloadPart, showToast, useOverlay } from "@/shared/ui";

import { AccountLink } from "./_account-link.comp.client";
import { useCartBump } from "./_cart-bump.hook.client";
import { formatCartLabel } from "./_cart-label.util";
import { dashboardReason } from "./_dashboard-reason.constants";
import { isCurrentPage } from "./_is-current-page.util";
import { mainNavigation } from "./_main-navigation.constants";
import { useSiteChromeAccount } from "./account.feature.client";

// Closed when the page opens, so it comes after the page or with the first opening.
const loadMenuDrawer = () => import("./_menu-drawer.comp.client").then((module) => module.MenuDrawer);

/** The radii inside the header are one step smaller than on the page. */
const headerRadii = "[--radius:0.75rem] [--radius-2xl:1.5rem] [--radius-field:0.75rem] [--radius-lg:0.75rem] [--radius-xl:0.875rem]";

function HeaderCartLink({ itemCount }: { itemCount: number }) {
  const { countRef, iconRef } = useCartBump<HTMLAnchorElement>(itemCount);

  return (
    <Link
      ref={iconRef}
      aria-label={formatCartLabel(itemCount)}
      className="relative flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-primary text-primary-foreground transition-colors hover:bg-primary-hover"
      href="/cart"
    >
      <CartLarge2 size={20} />
      {itemCount > 0 ? (
        <span
          ref={countRef}
          className="pointer-events-none absolute -inset-e-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 text-[11px] font-black leading-none text-white"
        >
          {formatNumber(itemCount)}
        </span>
      ) : null}
    </Link>
  );
}

/** The header: one row that sticks from `md`; on a phone the logo scrolls away and the row with the menu and the search stays. */
export function Header({ mapKey }: { mapKey: null | string }) {
  return <PathnameBoundary>{(pathname) => <HeaderFrame mapKey={mapKey} pathname={pathname} />}</PathnameBoundary>;
}

/** `pathname` is null in the shell that every address of a route shares. */
function HeaderFrame({ mapKey, pathname }: { mapKey: null | string; pathname: null | string }) {
  const { isMember } = useSiteChromeAccount();
  const { itemCount } = useCart();
  const { closeOverlay, isOpen, openOverlay } = useOverlay();
  const isMenuOpen = isOpen("mobile-menu");
  const delivery = useDeliveryAddress({ tell: showToast });

  return (
    <>
      <header className={`w-full bg-background px-4 pt-4 ${headerRadii} sm:px-6 md:sticky md:top-0 md:z-40 md:py-3`} data-site-bar="" data-site-header="">
        <div className="mx-auto max-w-7xl rounded-2xl pb-1 pt-2 md:py-0">
          <div className="flex items-center justify-between gap-2.5 lg:gap-4">
            <div className="flex w-full min-w-0 items-center justify-between gap-2.5 md:w-auto md:shrink-0 md:justify-start">
              <Link
                aria-label={`صفحه اصلی ${BRAND_NAME}`}
                className="flex min-h-11 w-full shrink-0 items-center justify-between gap-2.5 transition-opacity hover:opacity-85 md:w-auto md:justify-start"
                href="/"
              >
                <Image
                  alt={`لوگوی ${BRAND_NAME}`}
                  className="size-10 shrink-0 object-contain sm:size-11"
                  height={44}
                  preload
                  src={brandAssets.logo}
                  unoptimized
                  width={44}
                />
                <div className="flex flex-col items-end leading-none md:hidden">
                  <span className="-mb-1 text-lg font-black text-primary sm:text-base">{shopIdentity.latin.name}</span>
                  <span className="text-sm font-black text-foreground sm:text-base">{shopIdentity.latin.kind}</span>
                </div>
              </Link>
            </div>

            <nav aria-label="منوی اصلی" className="hidden shrink-0 items-center gap-1 md:flex">
              {mainNavigation.map(({ href, label }) => {
                const isActive = isCurrentPage(pathname, href);

                return (
                  <Link
                    key={href}
                    aria-current={isActive ? "page" : undefined}
                    className={`whitespace-nowrap rounded-lg px-2 py-2 text-xs font-bold transition-colors lg:px-3 lg:text-sm ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-default/60 hover:text-foreground"
                    }`}
                    href={href}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>

            <div className="hidden min-w-0 flex-1 items-center gap-2 md:flex">
              <LiveSearchBar />
              <DeliveryAddressButton
                className="flex h-[46px] max-w-36 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-default/40 px-3 text-xs font-bold text-foreground transition-colors hover:bg-surface-secondary lg:max-w-48 lg:px-3.5"
                delivery={delivery}
                onShow={() => openOverlay(deliveryAddressOverlay)}
              />
            </div>

            <div className="hidden shrink-0 items-center gap-2 md:flex">
              <AccountLink
                className="inline-flex min-h-11 cursor-pointer items-center whitespace-nowrap rounded-lg bg-surface px-3 py-2.5 text-xs font-bold text-foreground transition-colors hover:bg-surface-secondary lg:px-4"
                reason={dashboardReason}
              >
                داشبورد
              </AccountLink>
              <AccountLink
                aria-label={isMember ? "حساب کاربری" : "ورود به حساب کاربری"}
                className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-secondary text-secondary-foreground transition-colors hover:bg-primary"
              >
                <UserRounded size={20} />
              </AccountLink>
              <HeaderCartLink itemCount={itemCount} />
            </div>
          </div>
        </div>
      </header>

      <div className={`sticky top-0 z-40 w-full bg-background px-4 py-3 ${headerRadii} sm:px-6 md:hidden`} data-site-bar="">
        <div className="relative mx-auto flex max-w-7xl items-center gap-2.5">
          <Button
            aria-expanded={isMenuOpen}
            aria-haspopup="dialog"
            aria-label="باز کردن منو"
            className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-default/40 text-foreground transition-colors hover:bg-surface-secondary md:hidden"
            onPress={() => openOverlay("mobile-menu")}
            onPressStart={() => preloadPart(loadMenuDrawer)}
            type="button"
          >
            <HamburgerMenu size={22} />
          </Button>

          <LiveSearchBar />
        </div>
      </div>

      <LatePart isOpen={isMenuOpen} load={loadMenuDrawer} onUnavailable={() => closeOverlay()}>
        {(MenuDrawer) => (
          <MenuDrawer isMember={isMember} isOpen={isMenuOpen} itemCount={itemCount} onClose={closeOverlay} pathname={pathname} />
        )}
      </LatePart>

      <DeferredDeliveryAddressSheet delivery={delivery} mapKey={mapKey} />
    </>
  );
}
