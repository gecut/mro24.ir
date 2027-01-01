/** The tabs of the dashboard, in their order. The first one is the page without a query. */
export const dashboardTabs = ["overview", "orders", "wishlist", "addresses", "profile"] as const;

export type DashboardTab = (typeof dashboardTabs)[number];
