"use client";

import { Sheet } from "@heroui/react";
import { Widget } from "@solar-icons/react-perf/category/settings/Linear";
import { CartLarge2 } from "@solar-icons/react-perf/category/shopping/Linear";
import { CloseCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { UserRounded } from "@solar-icons/react-perf/category/users/Linear";
import Image from "next/image";
import Link from "next/link";

import { useSignOut } from "@/modules/account/features";
import { LiveSearchBar } from "@/modules/search/client";
import { BRAND_NAME, brandAssets, formatNumber } from "@/shared/lib";
import { showToast } from "@/shared/ui";

import { AccountLink } from "./_account-link.comp.client";
import { dashboardReason } from "./_dashboard-reason.constants";
import { isCurrentPage } from "./_is-current-page.util";
import { MainNavigationIcon } from "./_main-navigation-icon.comp";
import { mainNavigation } from "./_main-navigation.constants";

export type MenuDrawerProps = {
  isMember: boolean;
  isOpen: boolean;
  itemCount: number;
  /** `isNavigating`: a link of the drawer leads to another page. */
  onClose: (options?: { isNavigating?: boolean }) => void;
  pathname: null | string;
};

const accountButtonClassName =
  "flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-xs font-bold transition-colors";
const dashboardClassName = `${accountButtonClassName} bg-background text-foreground hover:bg-surface-secondary`;
const signClassName = `${accountButtonClassName} bg-secondary text-secondary-foreground hover:bg-primary`;

/** The menu of the phone: a drawer at the right edge with the search, the four links, the cart and the account. */
export function MenuDrawer({ isMember, isOpen, itemCount, onClose, pathname }: MenuDrawerProps) {
  const { signOut } = useSignOut(showToast);
  const leave = () => onClose({ isNavigating: true });

  return (
    <Sheet
      isDismissable
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      placement="right"
    >
      <Sheet.Backdrop variant="blur">
        <Sheet.Content className="w-[min(19rem,74vw)]! max-w-[min(19rem,74vw)]! rounded-none!">
          <Sheet.Dialog
            aria-label="منو"
            className="h-full w-full rounded-none! bg-background text-right text-foreground shadow-none"
            dir="rtl"
          >
            <Sheet.Header className="px-5 pb-3 pt-5">
              <div className="flex items-center justify-between gap-2">
                <Link
                  aria-label={`صفحه اصلی ${BRAND_NAME}`}
                  className="flex min-h-10 items-center transition-opacity hover:opacity-85"
                  href="/"
                  onClick={leave}
                >
                  <Image
                    alt={`لوگوی ${BRAND_NAME}`}
                    className="size-10 shrink-0 object-contain"
                    height={40}
                    src={brandAssets.logo}
                    unoptimized
                    width={40}
                  />
                </Link>
                <Sheet.CloseTrigger
                  aria-label="بستن منو"
                  className="static! top-auto! size-9 shrink-0 rounded-lg bg-surface p-2 text-muted hover:bg-surface-secondary hover:text-foreground"
                >
                  <CloseCircle size={20} />
                </Sheet.CloseTrigger>
              </div>
            </Sheet.Header>

            <Sheet.Body className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-3 scrollbar-none">
              <LiveSearchBar onNavigate={leave} placeholder="جستجوی محصول یا برند" variant="drawer" />

              <nav aria-label="منوی موبایل" className="space-y-2">
                {mainNavigation.map(({ href, label }) => {
                  const isActive = isCurrentPage(pathname, href);

                  return (
                    <Link
                      key={href}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex min-h-11 items-center gap-3 rounded-lg px-3.5 py-3 text-xs font-bold transition-colors sm:text-sm ${
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "bg-surface text-foreground hover:bg-surface-secondary"
                      }`}
                      href={href}
                      onClick={leave}
                    >
                      <MainNavigationIcon href={href} />
                      <span className="truncate">{label}</span>
                    </Link>
                  );
                })}
              </nav>
            </Sheet.Body>

            <Sheet.Footer className="flex-col items-stretch gap-2.5 bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <Link
                className="flex min-h-11 w-full items-center justify-between rounded-lg bg-primary px-3.5 py-3 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-hover sm:text-sm"
                href="/cart"
                onClick={leave}
              >
                <span className="flex items-center gap-2">
                  <CartLarge2 size={18} />
                  <span>سبد خرید</span>
                </span>
                {itemCount > 0 ? (
                  <span className="rounded-lg bg-red-600 px-2.5 py-0.5 text-xs font-black text-white">
                    {formatNumber(itemCount)}
                  </span>
                ) : null}
              </Link>

              <div className="grid grid-cols-2 gap-2">
                {/* For a guest the sign-in opens over the page, so the entry of the drawer in the history goes as usual. */}
                <AccountLink className={dashboardClassName} onClick={() => onClose({ isNavigating: isMember })} reason={dashboardReason}>
                  <Widget size={16} />
                  <span>داشبورد</span>
                </AccountLink>
                {isMember ? (
                  <button
                    className={signClassName}
                    onClick={() => {
                      onClose();
                      void signOut();
                    }}
                    type="button"
                  >
                    <UserRounded size={16} />
                    <span>خروج از حساب</span>
                  </button>
                ) : (
                  <AccountLink className={signClassName} onClick={() => onClose()}>
                    <UserRounded size={16} />
                    <span>ورود / ثبت‌نام</span>
                  </AccountLink>
                )}
              </div>
            </Sheet.Footer>
          </Sheet.Dialog>
        </Sheet.Content>
      </Sheet.Backdrop>
    </Sheet>
  );
}
