/** Whether a link of the frame leads to the page that is open, or to one above it. `pathname` is null until the address is known. */
export function isCurrentPage(pathname: null | string, href: string): boolean {
  if (pathname === null) return false;

  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

/** The pages of the cart and the checkout, which stand without the footer. */
export function isPurchasePage(pathname: null | string): boolean {
  return ["/cart", "/checkout"].some((href) => isCurrentPage(pathname, href));
}
