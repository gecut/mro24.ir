import type { MouseEvent } from "react";

import { cn } from "@heroui/styles";
import Link from "next/link";

import type { HeaderCategory, NavigationItem } from "./_navigation.types";

import { MobileNavigationLinks } from "./_mobile-navigation-links.comp";

export type MobileNavigationBodyProps = {
  categories: HeaderCategory[];
  navigation: NavigationItem[];
  onNavigate: (
    url: string,
    event?: MouseEvent<HTMLAnchorElement>,
    isExternal?: boolean,
  ) => void;
  pathname: string | null;
};

const pressClassName =
  "transition-transform duration-fast ease-standard select-none active:scale-[0.98] motion-reduce:active:scale-100";

/**
 * What the menu lists between its head and its foot: the pages as icon rows, then the categories, compact: equal-width
 * text tiles in two columns, no photos. Search is not here: the header always shows it.
 *
 * The rows and tiles opt out of the drawer's swipe-to-close, so a tap never turns into a drag.
 */
export function MobileNavigationBody({
  categories,
  navigation,
  onNavigate,
  pathname,
}: MobileNavigationBodyProps) {
  return (
    <div className="flex flex-1 flex-col gap-5">
      <MobileNavigationLinks
        navigation={navigation}
        onNavigate={onNavigate}
        pathname={pathname}
      />

      {categories.length > 0 ? (
        <nav aria-label="دسته‌ها" className="flex flex-col gap-2" data-base-ui-swipe-ignore>
          <h2 className="text-muted type-label">دسته‌ها</h2>
          <ul className="grid grid-cols-2 gap-2">
            {categories.map((category) => {
              const href = `/shop/c/${category.slug}`;
              const isCurrent = href === pathname;

              return (
                <li key={category.id}>
                  <Link
                    aria-current={isCurrent ? "page" : undefined}
                    className={cn(
                      pressClassName,
                      "type-caption min-h-control-sm rounded-soft flex w-full items-center justify-center px-2 font-normal",
                      isCurrent
                        ? "bg-accent text-accent-foreground"
                        : "bg-surface-secondary text-foreground pointer-fine:hover:bg-surface-tertiary",
                    )}
                    href={href}
                    onClick={(event) => onNavigate(href, event)}
                  >
                    <span className="truncate">{category.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}

      <p className="text-muted type-label mt-auto pt-2 text-center tracking-wider select-none">
        Powered by GecutWeb
      </p>
    </div>
  );
}
