import { type DashboardTab, dashboardTabs } from "./dashboard-tabs.constants";

export type DashboardAddress = {
  /** The order whose card the link opens. */
  order: null | string;
  tab: DashboardTab;
};

/** What the query of the dashboard asks for; anything unknown is the overview. */
export function readDashboardAddress(query: { get: (name: string) => null | string }): DashboardAddress {
  const tab = dashboardTabs.find((name) => name === query.get("tab")) ?? "overview";
  const order = query.get("order");

  return { order: tab === "orders" && order !== null && /^\d+$/u.test(order) ? order : null, tab };
}

/** The address of a tab, and of one order in its tab. */
export function dashboardHref({ order = null, tab }: Partial<DashboardAddress>): string {
  if (tab === undefined || tab === "overview") return "/profile";

  return order === null ? `/profile?tab=${tab}` : `/profile?tab=${tab}&order=${order}`;
}
