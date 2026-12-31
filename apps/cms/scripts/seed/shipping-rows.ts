/**
 * The shipping methods that a new shop starts with. The shop sends only by in-city courier. It starts switched off, because
 * only the owner can say where it goes and for how much: the panel turns it on with rings, cities or provinces.
 */
export const seedShippingRows = [
  {
    active: false,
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
