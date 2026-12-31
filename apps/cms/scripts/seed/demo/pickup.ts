import { recordSeedAction, SEED_CONTEXT, type SeedRuntime } from "../seed-helpers";

/** A way to take the goods at the shop. Only in the demo: whether a real shop has a counter is for its owner to say. */
export async function seedPickup({ admin, payload, summary }: SeedRuntime): Promise<void> {
  await payload.create({
    collection: "shipping-methods",
    context: SEED_CONTEXT,
    data: {
      active: true,
      code: "pickup",
      deliveryEstimate: "یک ساعت پس از پرداخت",
      paymentMode: "prepaid",
      price: 0,
      provider: "pickup",
      sortOrder: 3,
      title: "تحویل حضوری",
    },
    overrideAccess: true,
    user: admin,
  });
  recordSeedAction(summary, "shipping-methods", "created");
}
