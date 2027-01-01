import type { Metadata } from "next";

import { redirect } from "next/navigation";
import { Suspense } from "react";

import { loginRedirect } from "@/shared/lib";
import { getSession, webEnv } from "@/shared/lib/server";
import { Breadcrumb, FreshVisit, SectionHeading } from "@/shared/ui";

import { CheckoutPageSkeleton } from "./_page.skeleton";
import { CheckoutPanel } from "./panel.comp.client";
import { loadCheckoutPreview } from "./preview.service.server";

export const checkoutRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  title: "تسویه‌حساب",
};

/** Not `requireSession`: a member without a name gives it here, in the field of the receiver. */
async function SignedInCheckout() {
  const member = await getSession();

  if (member === null) redirect(loginRedirect("/checkout"));

  return (
    <FreshVisit memberId={member.id}>
      <CheckoutPanel
        customer={{ id: String(member.id), name: member.requiresProfileCompletion ? null : member.displayName, phone: member.phone }}
        initial={await loadCheckoutPreview()}
        mapKey={webEnv.neshanWebKey}
      />
    </FreshVisit>
  );
}

export function CheckoutRoutePage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pb-28 sm:px-6 md:pb-10" data-page-frame="">
      <Breadcrumb items={[{ href: "/", label: "خانه" }, { href: "/cart", label: "سبد خرید" }, { label: "تسویه‌حساب" }]} />
      <SectionHeading as="h1" title="تسویه‌حساب و ثبت نهایی سفارش" />
      <Suspense fallback={<CheckoutPageSkeleton />}>
        <SignedInCheckout />
      </Suspense>
    </div>
  );
}
