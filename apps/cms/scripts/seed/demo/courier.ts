import type { SeedRuntime } from "../seed-helpers";

import { SEED_CONTEXT } from "../seed-helpers";
import { demoBuyers, demoVisitors } from "./people";

/** Turns the courier on. The demo buyers live all over the country, so it goes to each of their cities; a real shop names its own area. */
export async function openDemoCourier({ admin, payload }: SeedRuntime): Promise<void> {
  await payload.update({
    collection: "shipping-methods",
    context: SEED_CONTEXT,
    data: { active: true, cities: [...new Set([...demoBuyers, ...demoVisitors].map(({ address }) => address.city))], },
    overrideAccess: true,
    user: admin,
    where: { active: { equals: false, }, code: { equals: "courier", }, },
  });
}
