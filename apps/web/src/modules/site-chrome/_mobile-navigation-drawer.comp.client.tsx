"use client";

import type { MouseEvent } from "react";

import { CloseButton } from "@heroui/react";
import { CloseCircle } from "@solar-icons/react-perf/category/ui/Linear";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { DeliveryAddressButton } from "@/modules/account/client";
import { type useDeliveryAddress } from "@/modules/account/features";
import { brandAssets } from "@/shared/lib";
import { CLOSE_MENU_LABEL, Drawer, DrawerSide } from "@/shared/ui";

import type { HeaderCategory, NavigationItem } from "./_navigation.types";

import { MobileNavigationBody } from "./_mobile-navigation-body.comp";
import { MobileNavigationFooter } from "./_mobile-navigation-footer.comp";

type MobileNavigationDrawerProps = {
  cartCount: number;
  categories: HeaderCategory[];
  delivery: ReturnType<typeof useDeliveryAddress>;
  navigation: NavigationItem[];
  onClose: (options?: { isNavigating?: boolean }) => void;
  onOpen: () => void;
  onShowAddresses: () => void;
  open: boolean;
  pathname: string | null;
  storeName: string;
  userName: string | null;
};

export function MobileNavigationDrawer({
  cartCount,
  categories,
  delivery,
  navigation,
  onClose,
  onOpen,
  onShowAddresses,
  open,
  pathname,
  storeName,
  userName,
}: MobileNavigationDrawerProps) {
  const router = useRouter();

  function handleNavigate(
    url: string,
    event?: MouseEvent<HTMLAnchorElement>,
    isExternal?: boolean,
  ) {
    if (isExternal) {
      onClose();

      return;
    }
    if (url === pathname) {
      onClose();

      return;
    }
    event?.preventDefault();
    onClose({ isNavigating: true });
    router.push(url);
  }

  return (
    <DrawerSide
      contentClassName="flex flex-1 flex-col overflow-y-auto overscroll-contain px-5 pb-4"
      footer={<MobileNavigationFooter cartCount={cartCount} onNavigate={handleNavigate} userName={userName} />}
      // A swipe from the edge opens the drawer; it only works when the overlay opens with it.
      onOpenChange={(nextOpen) => (nextOpen ? onOpen() : onClose())}
      open={open}
      side="right"
      // Swipe to open only from the edge of the header's first row (and the top banner above it
      // while it shows), over its 1rem padding: a full-height strip took taps and horizontal swipes
      // from cards and carousels on that edge.
      swipeAreaClassName="z-header fixed inset-s-0 top-0 h-header-row-with-banner w-4 touch-pan-y md:hidden"
    >
      <header className="flex items-center justify-between py-4">
        <Link
          aria-label={`صفحه اصلی ${storeName}`}
          className="select-none"
          data-base-ui-swipe-ignore
          href="/"
          onClick={(event) => handleNavigate("/", event)}
        >
          <Image alt="" height={40} src={brandAssets.logo} unoptimized width={40} />
        </Link>
        <Drawer.Close
          data-base-ui-swipe-ignore
          nativeButton
          render={
            <CloseButton
              aria-label={CLOSE_MENU_LABEL}
              className="bg-surface-secondary text-muted pointer-fine:hover:text-foreground pointer-fine:hover:bg-surface-tertiary rounded-soft size-control grid cursor-pointer place-items-center"
            >
              <CloseCircle className="size-5" />
            </CloseButton>
          }
        />
      </header>

      <DeliveryAddressButton
        className="bg-surface-secondary min-h-control mb-2 w-full justify-start gap-3 px-3.5"
        delivery={delivery}
        onShow={onShowAddresses}
      />
      <MobileNavigationBody
        categories={categories}
        navigation={navigation}
        onNavigate={handleNavigate}
        pathname={pathname}
      />
    </DrawerSide>
  );
}
