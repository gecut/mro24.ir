"use client";

import type { ReactNode } from "react";

import { Tabs } from "@heroui/react";
import { Heart } from "@solar-icons/react-perf/category/like/Linear";
import { MapPoint } from "@solar-icons/react-perf/category/map/Linear";
import { Widget } from "@solar-icons/react-perf/category/settings/Linear";
import { Bag4 } from "@solar-icons/react-perf/category/shopping/Linear";
import { UserRounded } from "@solar-icons/react-perf/category/users/Linear";

import { OrdersPanel, RecentOrders } from "@/modules/orders";
import { type OrderSummary, useOrdersPanel } from "@/modules/orders/features";
import { showToast } from "@/shared/ui";

import type { AccountAddress, AccountUser, WishlistProduct } from "./profile.types";

import { AddressesTab } from "./_addresses-tab.comp.client";
import { OverviewTab } from "./_overview-tab.comp.client";
import { ProfileTab } from "./_profile-tab.comp.client";
import { WishlistTab } from "./_wishlist-tab.comp.client";
import { type DashboardTab, dashboardTabs } from "./dashboard-tabs.constants";
import { useDashboardTabs } from "./dashboard-tabs.feature.client";
import { useDeliveryAddress } from "./delivery-address.feature.client";
import { useAccountWishlist } from "./wishlist.feature.client";

export type DashboardProps = {
  addresses: AccountAddress[];
  /** `webEnv.neshanWebKey` of the server; null leaves the map out. */
  mapKey: null | string;
  orders: OrderSummary[];
  user: AccountUser;
  wishlist: WishlistProduct[];
};

const tabLooks: Record<DashboardTab, { icon: ReactNode; label: string }> = {
  addresses: { icon: <MapPoint className="shrink-0" size={16} />, label: "آدرس‌های من" },
  orders: { icon: <Bag4 className="shrink-0" size={16} />, label: "سفارشات انجام شده" },
  overview: { icon: <Widget className="shrink-0" size={16} />, label: "شماتیک کلی" },
  profile: { icon: <UserRounded className="shrink-0" size={16} />, label: "پروفایل کاربر" },
  wishlist: { icon: <Heart className="shrink-0" size={16} />, label: "علاقه‌مندی‌ها" },
};

const panelClass = "mt-0 min-w-0 w-full p-0";

/** The account of the member on one page, in five tabs. */
export function Dashboard({ addresses: initialAddresses, mapKey, orders, user, wishlist }: DashboardProps) {
  const tabs = useDashboardTabs();
  const panel = useOrdersPanel({ initial: orders, openOrderId: tabs.openOrderId });
  const { addresses: known, choose, current, remove, take } = useDeliveryAddress({ initial: initialAddresses, tell: showToast });
  const products = useAccountWishlist(wishlist);
  const addresses = known ?? initialAddresses;

  return (
    <Tabs
      className="w-full flex-col gap-6"
      onSelectionChange={(key) => {
        const next = dashboardTabs.find((tab) => tab === key);

        if (next && next !== tabs.current) tabs.choose(next);
      }}
      orientation="horizontal"
      selectedKey={tabs.current}
    >
      <div className="w-full overflow-x-auto rounded-2xl bg-default/60 p-2 scrollbar-none [--radius-2xl:1.5rem] [--radius-xl:0.875rem] sm:p-2.5 md:overflow-visible" data-page-frame="">
        <Tabs.List aria-label="بخش‌های داشبورد کاربری" className="flex w-max min-w-full flex-row items-center gap-1.5 bg-transparent p-0 sm:gap-2 md:flex md:w-full">
          {dashboardTabs.map((tab) => (
            <Tabs.Tab
              key={tab}
              className="flex h-auto min-h-11 w-auto shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[16px] px-4 py-2.5 text-xs font-bold text-foreground transition-colors hover:bg-default/30 data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground data-[selected=true]:hover:bg-primary sm:rounded-[14px] md:flex-1 md:px-2.5 lg:px-3 xl:px-4 xl:text-sm"
              id={tab}
            >
              {tabLooks[tab].icon}
              <span>{tabLooks[tab].label}</span>
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </div>

      <div className="w-full">
        <Tabs.Panel className={panelClass} id="overview">
          <OverviewTab
            addresses={addresses}
            choose={choose}
            current={current}
            onManageAddresses={() => tabs.choose("addresses")}
            orderCount={panel.all.length}
            recentOrders={<RecentOrders orders={panel.all} />}
          />
        </Tabs.Panel>
        <Tabs.Panel className={panelClass} id="orders">
          <OrdersPanel panel={panel} />
        </Tabs.Panel>
        <Tabs.Panel className={panelClass} id="wishlist">
          <WishlistTab products={products} />
        </Tabs.Panel>
        <Tabs.Panel className={panelClass} id="addresses">
          <AddressesTab addresses={addresses} choose={choose} current={current} mapKey={mapKey} remove={remove} take={take} />
        </Tabs.Panel>
        <Tabs.Panel className={panelClass} id="profile">
          <ProfileTab user={user} />
        </Tabs.Panel>
      </div>
    </Tabs>
  );
}
