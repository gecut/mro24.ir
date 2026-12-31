import { buttonVariants, cn } from "@heroui/styles";
import { AltArrowDown } from "@solar-icons/react-perf/category/arrows/Linear";
import { MapPoint } from "@solar-icons/react-perf/category/map/Linear";
import { CartLarge2 } from "@solar-icons/react-perf/category/shopping/Linear";
import { HamburgerMenu } from "@solar-icons/react-perf/category/ui/Linear";
import { UserRounded } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";

import { getSiteChrome } from "@/modules/content/server";
import { BRAND_NAME, fallbackNavigation } from "@/shared/lib";

import { BrandLink } from "./_brand-link.comp";
import { HeaderBar } from "./_header-bar.comp.client";
import { barLinkClassName, quietButtonClassName, roundButtonClassName } from "./_header-look.constants";
import { desktopNavigation, headerNavigation } from "./_header-navigation.util";
import { HeaderSearchForm } from "./_search-form.comp";

/** Reads the cached site chrome itself, so the layout never waits for content. */
export async function Header() {
  const { categories, navigation, storeName } = await getSiteChrome();

  return <HeaderBar categories={categories} navigation={headerNavigation(navigation)} storeName={storeName} />;
}

/**
 * Static header shown while the site chrome loads. It mirrors the live `HeaderBar` box for box, so swapping it for the
 * live header moves nothing.
 */
export function HeaderFallback() {
  return (
    <header className="z-header header-sticky bg-background text-foreground" data-site-header="">
      <nav aria-label="ناوبری اصلی" className="site-container">
        <BrandLink place="phone" storeName={BRAND_NAME} />
        <div className="flex h-18 items-center gap-2.5">
          <span aria-hidden="true" className={cn(quietButtonClassName, "size-12 shrink-0 lg:hidden")}>
            <HamburgerMenu className="size-6" />
          </span>
          <BrandLink place="bar" storeName={BRAND_NAME} />
          <div className="hidden shrink-0 items-center gap-1 lg:flex">
            <span aria-hidden="true" className={barLinkClassName}>
              دسته‌بندی‌ها
              <AltArrowDown className="ms-1 size-4" />
            </span>
            {desktopNavigation(fallbackNavigation).map((item) => (
              <Link key={item.url} className={barLinkClassName} href={item.url}>
                {item.label}
              </Link>
            ))}
          </div>
          <HeaderSearchForm className="flex-1" />
          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <span aria-hidden="true" className={cn(quietButtonClassName, "px-3.5")}>
              <MapPoint className="text-accent size-4.5" />
              انتخاب نشانی
            </span>
            <span aria-hidden="true" className={cn(quietButtonClassName, "px-4")}>
              داشبورد
            </span>
            <Link aria-label="ورود به حساب کاربری" className={cn(roundButtonClassName, "tone-ink")} href="/auth">
              <UserRounded className="size-5" />
            </Link>
            <Link
              aria-label="سبد خرید"
              className={buttonVariants({ className: "size-control min-w-control", isIconOnly: true, variant: "primary" })}
              href="/cart"
            >
              <CartLarge2 className="size-5" />
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}
