"use client";

import { Button } from "@heroui/react";
import { cn } from "@heroui/styles";
import { CartLarge2 } from "@solar-icons/react-perf/category/shopping/Linear";
import { CloseCircle, HamburgerMenu } from "@solar-icons/react-perf/category/ui/Linear";
import { UserRounded } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";

import { DeferredDeliveryAddressSheet, DeliveryAddressButton, deliveryAddressOverlay } from "@/modules/account/client";
import { useDeliveryAddress } from "@/modules/account/features";
import { cartFocusReturnProps } from "@/modules/carts";
import { useCart } from "@/modules/carts/features";
import { DeferredDesktopSearch, DeferredMobileSearchSheet } from "@/modules/search/client";
import { CLOSE_MENU_LABEL, LatePart, PathnameBoundary, useOverlay } from "@/shared/ui";

import type { HeaderCategory, NavigationItem } from "./_navigation.types";

import { AccountLink } from "./_account-link.comp.client";
import { BrandLink } from "./_brand-link.comp";
import { useBrowserThemeColor } from "./_browser-theme-color.hook.client";
import { CartCount } from "./_cart-count.comp.client";
import { formatCartLabel } from "./_cart-label.util";
import { HeaderCategoryMenu } from "./_header-category-menu.comp.client";
import { barLinkClassName, quietButtonClassName, roundButtonClassName } from "./_header-look.constants";
import { desktopNavigation } from "./_header-navigation.util";
import { HeaderSearchForm } from "./_search-form.comp";
import { useSiteChromeAccount } from "./account.feature.client";

// Closed when the page opens, so they come after the page or with the first opening.
const loadNavigationDrawer = () => import("./_mobile-navigation-drawer.comp.client").then((module) => module.MobileNavigationDrawer);

type HeaderBarProps = {
  categories: HeaderCategory[];
  navigation: NavigationItem[];
  storeName: string;
};

type HeaderBarFrameProps = HeaderBarProps & {
  /** `null` in the shell that every address of a route shares. */
  pathname: string | null;
};

function isCurrentPage(pathname: string | null, url: string) {
  return pathname !== null && (pathname === url || (url !== "/" && pathname.startsWith(`${url}/`)));
}

export function HeaderBar(props: HeaderBarProps) {
  return <PathnameBoundary>{(pathname) => <HeaderBarFrame {...props} pathname={pathname} />}</PathnameBoundary>;
}

function HeaderBarFrame({ categories, navigation, pathname, storeName }: HeaderBarFrameProps) {
  const { userName } = useSiteChromeAccount();
  const { itemCount: cartCount, openCart } = useCart();
  const { closeOverlay, isOpen: isOverlayOpen, openOverlay } = useOverlay();
  const open = isOverlayOpen("mobile-menu");
  const delivery = useDeliveryAddress();
  const showAddresses = () => openOverlay(deliveryAddressOverlay);

  useBrowserThemeColor(pathname);

  return (
    <>
      {/* White and flat. Below lg it has two rows: the logo scrolls away and the menu with the search stays (header-sticky). */}
      <header className="z-header header-sticky bg-background text-foreground" data-site-header="">
        <nav aria-label="ناوبری اصلی" className="site-container">
          <BrandLink place="phone" storeName={storeName} />
          <div className="flex h-18 items-center gap-2.5">
            <Button
              aria-controls="mobile-navigation"
              aria-expanded={open}
              aria-label={open ? CLOSE_MENU_LABEL : "باز کردن منو"}
              className={cn(quietButtonClassName, "size-12 shrink-0 lg:hidden")}
              isIconOnly
              onPress={() => (open ? closeOverlay() : openOverlay("mobile-menu"))}
              type="button"
              variant="ghost"
            >
              {open ? <CloseCircle className="size-6" /> : <HamburgerMenu className="size-6" />}
            </Button>
            {/* A tap opens the search sheet with the keyboard; before that is loaded, the form itself searches. */}
            <HeaderSearchForm className="flex-1 lg:hidden" />

            <BrandLink place="bar" storeName={storeName} />
            <div className="hidden shrink-0 items-center gap-1 lg:flex">
              <HeaderCategoryMenu categories={categories} pathname={pathname} />
              {desktopNavigation(navigation).map((item) => (
                <Link
                  key={`${item.url}-${item.label}`}
                  aria-current={isCurrentPage(pathname, item.url) ? "page" : undefined}
                  className={barLinkClassName}
                  href={item.url}
                  rel={item.newTab ? "noreferrer" : undefined}
                  target={item.newTab ? "_blank" : undefined}
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <DeferredDesktopSearch categories={categories} />
            <div className="hidden shrink-0 items-center gap-2 lg:flex">
              <DeliveryAddressButton
                className={cn(quietButtonClassName, "max-w-48 px-3.5")}
                delivery={delivery}
                onShow={showAddresses}
              />
              <AccountLink className={cn(quietButtonClassName, "px-4")} href="/profile" reason="account">
                داشبورد
              </AccountLink>
              <Link
                aria-label={userName ?? "ورود به حساب کاربری"}
                className={cn(roundButtonClassName, "tone-ink")}
                href={userName ? "/profile" : "/auth"}
              >
                <UserRounded className="size-5" />
              </Link>
              <Button
                aria-label={formatCartLabel(cartCount)}
                className="size-control min-w-control overflow-visible"
                {...cartFocusReturnProps("trigger")}
                isIconOnly
                onPress={() => openCart()}
                type="button"
                variant="primary"
              >
                <CartCount className="size-full" count={cartCount}>
                  <CartLarge2 className="size-5" />
                </CartCount>
              </Button>
            </div>
          </div>
        </nav>
      </header>

      {/* Outside the header, so that no layer of the header holds the fixed layers of the drawer. */}
      <LatePart isOpen={open} load={loadNavigationDrawer} onUnavailable={() => closeOverlay()}>
        {(MobileNavigationDrawer) => (
          <MobileNavigationDrawer
            cartCount={cartCount}
            categories={categories}
            delivery={delivery}
            navigation={navigation}
            onClose={(options) => closeOverlay(options)}
            onOpen={() => openOverlay("mobile-menu")}
            onShowAddresses={showAddresses}
            open={open}
            pathname={pathname}
            storeName={storeName}
            userName={userName}
          />
        )}
      </LatePart>

      <DeferredDeliveryAddressSheet delivery={delivery} />

      {/* Opens from the search field of the phone (`data-search-trigger`); portalled to <body> after hydration. */}
      <DeferredMobileSearchSheet categories={categories} pathname={pathname} />
    </>
  );
}
