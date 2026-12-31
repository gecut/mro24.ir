import { PROVINCE_CODES } from "@nexload-sdk/persian/geo";

import type { SeedRuntime } from "../seed-helpers";

import { SEED_CONTEXT } from "../seed-helpers";

/** Turns the courier on. The demo buyers live all over the country, so it goes to every province; a real shop names its own area. */
export async function openDemoCourier({ admin, payload }: SeedRuntime): Promise<void> {
  await payload.update({
    collection: "shipping-methods",
    context: SEED_CONTEXT,
    data: { active: true, provinces: [...PROVINCE_CODES], },
    overrideAccess: true,
    user: admin,
    where: { active: { equals: false, }, code: { equals: "courier", }, },
  });
}
