import type { Metadata } from "next";

import "server-only";

import { requireSession, webEnv } from "@/shared/lib/server";
import { Breadcrumb, FreshVisit, SectionHeading } from "@/shared/ui";

import { dashboardHref, readDashboardAddress } from "./dashboard-address.util";
import { Dashboard } from "./dashboard.comp.client";
import { loadDashboard } from "./profile.service.server";

export const dashboardRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  title: "داشبورد کاربری",
};

export type DashboardRouteProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function DashboardRoutePage({ searchParams }: DashboardRouteProps) {
  const query = await searchParams;
  const address = readDashboardAddress({
    get: (name) => {
      const value = query[name];

      return typeof value === "string" ? value : null;
    },
  });
  // The sign-in leads back to the same tab and order.
  const user = await requireSession(dashboardHref(address));

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-8 sm:px-6">
      <Breadcrumb items={[{ href: "/", label: "خانه" }, { label: "داشبورد کاربری" }]} />
      <SectionHeading as="h1" title="داشبورد کاربری" />
      <FreshVisit memberId={user.id}>
        <Dashboard {...(await loadDashboard())} mapKey={webEnv.neshanWebKey} user={user} />
      </FreshVisit>
    </div>
  );
}
