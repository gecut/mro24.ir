"use client";

import { useSearchParams } from "next/navigation";

import type { DashboardTab } from "./dashboard-tabs.constants";

import { dashboardHref, readDashboardAddress } from "./dashboard-address.util";

/** The open tab. It stands in the query, so a link opens a tab and a reload keeps it. */
export function useDashboardTabs() {
  const { order, tab } = readDashboardAddress(useSearchParams());

  return {
    /** Changes the address without a request: the page has the data of every tab. */
    choose: (next: DashboardTab) => window.history.replaceState(null, "", dashboardHref({ tab: next })),
    current: tab,
    /** The order that the link asks for. */
    openOrderId: order,
  };
}
