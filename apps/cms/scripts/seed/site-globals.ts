import { shopIdentity } from "@repo/schema/content/shop-identity";

/** The settings that a new shop starts with. The staff change them in the panel afterwards. */
export const seedStoreSettings = {
  defaultSeoDescription: shopIdentity.description,
  defaultSeoTitle: `${shopIdentity.name} | ${shopIdentity.tagline}`,
  orderNumberPrefix: shopIdentity.orderNumberPrefix,
  paymentTimeoutMinutes: 20,
  storeName: shopIdentity.name,
};
