import type { ApiAuthContext } from "@/shared/lib";

import { setCustomerSession } from "@/modules/auth";
import { cms, consumeRateLimit, customerCmsOptions, protectedProcedures, requestClientIdentity } from "@/shared/lib";

import { locateAddress } from "./_neshan.adapter";

async function saveProfileName (
  context: ApiAuthContext,
  input: { firstName: string; lastName: string }
) {
  const result = await cms.operations.customers.completeProfile(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  );
  // The spread keeps sessionVersion: renaming must not end the customer's sessions.
  setCustomerSession(
    context, {
      ...context.session,
      displayName: result.fullName,
      profileComplete: true,
    }
  );

  return result;
}

export const customerRouter = {
  completeProfile: protectedProcedures.customers.completeProfile.handler(({ context, input, }) => saveProfileName(
    context, input
  )),
  createAddress: protectedProcedures.customers.createAddress.handler(({ context, input, }) => cms.operations.customers.createAddress(
    { customer: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  listAddresses: protectedProcedures.customers.listAddresses.handler(({ context, }) => cms.operations.customers.listAddresses(
    { customerId: context.session.userId, }, customerCmsOptions(context)
  )),
  /** Each call costs the shop a request of its map plan, so only a customer who signed in gets a few. */
  locateAddress: protectedProcedures.customers.locateAddress.handler(async ({ context, errors, input, }) => {
    if (!consumeRateLimit(
      `locate-address-client:${requestClientIdentity(context)}`, 120, 10 * 60_000
    ) || !consumeRateLimit(
      `locate-address:${context.session.userId}`, 60, 10 * 60_000
    )) {
      throw errors.RATE_LIMITED();
    }

    return { located: await locateAddress(input), };
  }),
  removeAddress: protectedProcedures.customers.removeAddress.handler(({ context, input, }) => cms.operations.customers.removeAddress(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  setDefaultAddress: protectedProcedures.customers.setDefaultAddress.handler(({ context, input, }) => cms.operations.customers.setDefaultAddress(
    { customerId: context.session.userId, ...input, }, customerCmsOptions(context)
  )),
  updateAddress: protectedProcedures.customers.updateAddress.handler(({ context, input, }) => {
    const { addressId, ...data } = input;

    return cms.operations.customers.updateAddress(
      { addressId, customerId: context.session.userId, data, }, customerCmsOptions(context)
    );
  }),
  updateProfile: protectedProcedures.customers.updateProfile.handler(({ context, input, }) => saveProfileName(
    context, input
  )),
};
