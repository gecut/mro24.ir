import { requireSession, webEnv } from "@/shared/lib/server";
import { FreshVisit } from "@/shared/ui";

import { AddressesPage } from "./addresses.page.client";
import { loadAddresses, loadDeliveryArea } from "./profile.service.server";

export async function AccountAddressesRoutePage() {
  const { id: memberId } = await requireSession("/profile/addresses");

  const [initial, deliveryArea] = await Promise.all([loadAddresses(), loadDeliveryArea()]);

  return (
    <FreshVisit memberId={memberId}>
      <AddressesPage deliveryArea={deliveryArea} initial={initial} mapKey={webEnv.neshanWebKey} />
    </FreshVisit>
  );
}
