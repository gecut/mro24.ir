import "server-only";

import { loadOrders } from "@/modules/orders/server";
import { serverApi } from "@/shared/lib/server";

/** What the tabs of the dashboard show of the signed-in member. */
export async function loadDashboard() {
  const api = await serverApi();
  const [addresses, orders, wishlist] = await Promise.all([api.customers.listAddresses({}), loadOrders(), api.wishlist.list({})]);

  return { addresses, orders, wishlist };
}
