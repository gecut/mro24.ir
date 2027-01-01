import { BRAND_NAME } from "@/shared/lib";

import type { SiteChrome } from "./site-chrome.types";

/** The chrome without CMS data: shown when the CMS fails and while the real chrome streams in. */
export const fallbackSiteChrome: SiteChrome = {
  categories: [],
  contactInfo: { address: null, email: null, hours: null, mobile: null, phone: null, promo: null },
  legalLinks: [],
  storeName: BRAND_NAME,
  trust: { enamad: null, samandehi: null },
};
