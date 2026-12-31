import type { MouseEvent } from "react";

import { cn } from "@heroui/styles";
import { Phone } from "@solar-icons/react-perf/category/call/Linear";
import { HandShake } from "@solar-icons/react-perf/category/hands/Linear";
import { Notebook } from "@solar-icons/react-perf/category/notes/Linear";
import { Shop } from "@solar-icons/react-perf/category/shopping/Linear";
import {
  Home2,
  InfoCircle,
} from "@solar-icons/react-perf/category/style/Linear";
import { Link as LinkIcon } from "@solar-icons/react-perf/category/text-formatting/Linear";
import Link from "next/link";
import { match } from "ts-pattern";

import type { NavigationItem } from "./_navigation.types";

export type MobileNavigationLinksProps = {
  navigation: NavigationItem[];
  onNavigate: (
    url: string,
    event?: MouseEvent<HTMLAnchorElement>,
    isExternal?: boolean,
  ) => void;
  pathname: string | null;
};

function isCurrentPage(pathname: string | null, url: string) {
  if (pathname === null) return false;

  return url === "/"
    ? pathname === "/"
    : pathname === url || pathname.startsWith(`${url}/`);
}

// One icon per storefront page; the CMS can name any URL, so an unknown one gets a plain link icon.
function iconFor(url: string) {
  return match(url)
    .with("/", () => Home2)
    .with("/shop", () => Shop)
    .with("/blogs", () => Notebook)
    .with("/about-us", () => InfoCircle)
    .with("/contact", () => Phone)
    .with("/cooperation", () => HandShake)
    .otherwise(() => LinkIcon);
}

/** Every CMS page as an icon row: the drawer's main list, under the account and above the categories. */
export function MobileNavigationLinks({
  navigation,
  onNavigate,
  pathname,
}: MobileNavigationLinksProps) {
  return (
    <nav aria-label="صفحه‌ها" data-base-ui-swipe-ignore>
      <ul className="grid gap-2">
        {navigation.map((item) => {
          const isCurrent = isCurrentPage(pathname, item.url);
          const Icon = iconFor(item.url);

          return (
            <li key={`${item.url}-${item.label}`}>
              <Link
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "type-caption min-h-control rounded-soft duration-fast ease-standard flex items-center gap-3 px-3.5 transition-transform select-none",
                  "font-semibold active:scale-[0.98] motion-reduce:active:scale-100",
                  isCurrent
                    ? "bg-accent text-accent-foreground"
                    : "bg-surface-secondary text-foreground pointer-fine:hover:bg-surface-tertiary",
                )}
                href={item.url}
                onClick={(event) => onNavigate(item.url, event, item.newTab)}
                rel={item.newTab ? "noreferrer" : undefined}
                target={item.newTab ? "_blank" : undefined}
              >
                <Icon
                  aria-hidden="true"
                  className="size-5 shrink-0"
                />
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
