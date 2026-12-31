/**
 * The shipping methods that a new shop starts with. The shop sends only by in-city courier; its fee is set per map zone
 * in the panel, and the flat price here is the fallback until the owner draws the zones.
 */
export const seedShippingRows = [
  {
    code: "courier",
    paymentMode: "prepaid",
    provider: "courier",
    deliveryEstimate: "تحویل همان روز در محدوده شهر",
    freeAbove: 3_500_000,
    price: 120_000,
    sortOrder: 0,
    title: "پیک درون‌شهری",
  },
] as const;
