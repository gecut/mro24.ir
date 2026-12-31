"use client";

import { useEffect, useState } from "react";

import { PAGE_THEME_COLOR } from "./_theme-color.constants";

const BANNER_SELECTOR = "[data-top-banner]";

function themeColorMeta(): HTMLMetaElement {
  const existing = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

  if (existing) return existing;

  const meta = document.createElement("meta");
  meta.name = "theme-color";
  document.head.append(meta);

  return meta;
}

/** Whether the top banner covers the top edge of the screen; it may stream in after the header. */
function useBannerAtTop(pathname: string | null): boolean {
  const [bannerAtTop, setBannerAtTop] = useState(false);

  useEffect(() => {
    let intersection: IntersectionObserver | null = null;

    const watch = (banner: Element) => {
      // The root shrinks to the top line of the screen: the banner intersects only while it covers it.
      intersection = new IntersectionObserver(
        ([entry]) => setBannerAtTop(entry?.isIntersecting ?? false),
        { rootMargin: "0px 0px -99% 0px" },
      );
      intersection.observe(banner);
    };

    const found = document.querySelector(BANNER_SELECTOR);
    const mutation = new MutationObserver(() => {
      const banner = document.querySelector(BANNER_SELECTOR);

      if (!banner) return;
      mutation.disconnect();
      watch(banner);
    });

    if (found) watch(found);
    else mutation.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutation.disconnect();
      intersection?.disconnect();
    };
  }, [pathname]);

  return bannerAtTop;
}

/**
 * Keeps the browser bar (Safari's tinted toolbar and status bar) the colour of what holds the top of the screen: the
 * announcement while it shows, and the white of the header everywhere else. The colour is read from the element itself,
 * so it always matches the rendered fill.
 */
export function useBrowserThemeColor(pathname: string | null) {
  const bannerAtTop = useBannerAtTop(pathname);

  useEffect(() => {
    // The banner may have left the page since it was last seen (the checkout flow hides it).
    const banner = bannerAtTop ? document.querySelector(BANNER_SELECTOR) : null;

    themeColorMeta().content = banner ? getComputedStyle(banner).backgroundColor : PAGE_THEME_COLOR;
  }, [bannerAtTop, pathname]);
}
