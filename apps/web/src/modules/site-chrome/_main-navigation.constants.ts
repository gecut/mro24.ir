/** The four links of the shop, the same in the header, the drawer and the bar of the phone. */
export const mainNavigation = [
  { href: "/", label: "خانه" },
  { href: "/shop", label: "محصولات" },
  { href: "/blogs", label: "مقالات" },
  { href: "/contact", label: "تماس با ما" },
] as const;

export type MainNavigationHref = (typeof mainNavigation)[number]["href"];
