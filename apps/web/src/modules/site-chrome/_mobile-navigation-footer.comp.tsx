import type { MouseEvent } from "react";

import { cn } from "@heroui/styles";
import { Widget } from "@solar-icons/react-perf/category/settings/Linear";
import { CartLarge2 } from "@solar-icons/react-perf/category/shopping/Linear";
import { UserRounded } from "@solar-icons/react-perf/category/users/Linear";
import Link from "next/link";

import { formatNumber } from "@/shared/lib";

import { formatCartLabel } from "./_cart-label.util";

export type MobileNavigationFooterProps = {
  cartCount: number;
  onNavigate: (url: string, event?: MouseEvent<HTMLAnchorElement>) => void;
  userName: string | null;
};

const linkClassName =
  "type-caption min-h-control rounded-soft duration-fast ease-standard flex items-center gap-2 px-3.5 font-semibold transition-transform select-none active:scale-[0.98] motion-reduce:active:scale-100";

/** What the visitor owns, always in reach at the foot of the menu: the cart, and the account or the way into it. */
export function MobileNavigationFooter({ cartCount, onNavigate, userName }: MobileNavigationFooterProps) {
  const accountUrl = userName ? "/profile" : "/auth";
  const AccountIcon = userName ? Widget : UserRounded;

  return (
    <div className="grid gap-2">
      <Link
        aria-label={formatCartLabel(cartCount)}
        className={cn(linkClassName, "bg-accent text-accent-foreground")}
        href="/cart"
        onClick={(event) => onNavigate("/cart", event)}
      >
        <CartLarge2 aria-hidden="true" className="size-5 shrink-0" />
        <span className="flex-1">سبد خرید</span>
        {cartCount > 0 ? (
          <span className="tone-sale rounded-soft-sm type-label px-2.5 py-0.5 tabular-nums">{formatNumber(cartCount)}</span>
        ) : null}
      </Link>
      <Link
        className={cn(linkClassName, "tone-ink justify-center")}
        href={accountUrl}
        onClick={(event) => onNavigate(accountUrl, event)}
      >
        <AccountIcon aria-hidden="true" className="size-5 shrink-0" />
        <span className="truncate">{userName ?? "ورود یا ثبت‌نام"}</span>
      </Link>
    </div>
  );
}
