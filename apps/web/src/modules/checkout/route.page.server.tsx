import type { Metadata } from "next";

import { Suspense } from "react";

import { loadDeliveryArea } from "@/modules/account/server";
import { getSiteChrome } from "@/modules/content/server";
import { requireSession, webEnv } from "@/shared/lib/server";
import { FreshVisit, PageHeader, RouteLoading } from "@/shared/ui";

import { CheckoutPanel } from "./panel.comp.client";
import { loadCheckoutPreview } from "./preview.service.server";

export const checkoutRouteMetadata: Metadata = {
  robots: { follow: false, index: false },
  title: "تسویه حساب",
};

async function SignedInCheckout() {
  const { id: memberId } = await requireSession("/checkout");
  const [{ legalLinks }, initial, deliveryArea] = await Promise.all([
    getSiteChrome(),
    loadCheckoutPreview(),
    loadDeliveryArea(),
  ]);

  return (
    <div className="pb-section pt-header-clear">
      <div className="site-container">
        <PageHeader
          className="mb-6"
          description="نشانی، روش ارسال و مبلغ نهایی را مرور کنید؛ سپس برای پرداخت به درگاه منتقل می‌شوید."
          title="تسویه حساب"
        />
        <FreshVisit memberId={memberId}>
          <CheckoutPanel deliveryArea={deliveryArea} initial={initial} legalLinks={legalLinks} mapKey={webEnv.neshanWebKey} />
        </FreshVisit>
      </div>
    </div>
  );
}

export function CheckoutRoutePage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <SignedInCheckout />
    </Suspense>
  );
}
