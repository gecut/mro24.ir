/** The dashboard with this order open, where it can be paid. */
export function orderAddress(orderId: number | string): string {
  return `/profile?tab=orders&order=${orderId}`;
}
