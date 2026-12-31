"use client";

import { Heart } from "@solar-icons/react-perf/category/like/Linear";
import { MapPoint } from "@solar-icons/react-perf/category/map/Linear";
import { Bell } from "@solar-icons/react-perf/category/notifications/Linear";
import { Widget } from "@solar-icons/react-perf/category/settings/Linear";
import { Bag } from "@solar-icons/react-perf/category/shopping/Linear";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { PathnameBoundary } from "@/shared/ui";

const links = [
  ["نمای کلی", "/profile", Widget],
  ["سفارش‌ها", "/profile/orders", Bag],
  ["نشانی‌ها", "/profile/addresses", MapPoint],
  ["علاقه‌مندی‌ها", "/profile/wish-list", Heart],
  ["اعلان‌ها", "/profile/notifications", Bell],
] as const;

/** The sections of the account as tabs on one grey panel, with the current one in accent. */
function ProfileNavigation({ pathname }: { pathname: string | null }) {
  const navRef = useRef<HTMLElement>(null);

  // On a phone the sections are wider than the screen, so the current one is brought to the middle of the row.
  // Only the row scrolls: `scrollIntoView` could move the page too. The distance is physical, so it holds in RTL.
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector('[aria-current="page"]');

    if (!nav || !current) return;
    const row = nav.getBoundingClientRect();
    const link = current.getBoundingClientRect();

    nav.scrollBy({ left: link.left + link.width / 2 - (row.left + row.width / 2) });
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      aria-label="بخش‌های حساب"
      className="bg-surface-secondary rounded-card hide-scrollbar flex gap-1.5 overflow-x-auto p-2"
    >
      {links.map(([label, href, Icon]) => {
        const isActive = pathname === href || (href !== "/profile" && pathname?.startsWith(`${href}/`));

        return (
          <Link
            key={href}
            aria-current={isActive ? "page" : undefined}
            className={`type-caption min-h-control duration-fast ease-standard rounded-soft flex shrink-0 grow items-center justify-center gap-2 px-4 font-semibold whitespace-nowrap transition-colors ${
              isActive
                ? "bg-accent text-accent-foreground"
                : "text-foreground pointer-fine:hover:bg-surface-tertiary"
            }`}
            href={href}
          >
            <Icon aria-hidden="true" className="size-5" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function ProfileShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="pb-section pt-header-clear">
      <div className="site-container grid grid-cols-1 items-start gap-6">
        <PathnameBoundary>{(pathname) => <ProfileNavigation pathname={pathname} />}</PathnameBoundary>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
