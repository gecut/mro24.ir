import { type cmsOperations } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { customerDisplayName, isCustomerProfileComplete, requireCustomer } from "@/modules/auth";
import { withTransaction } from "@nexload-sdk/payload-hooks";

import { toAddressData } from "./_address-input.mapper";
import { toAddress } from "./address.mapper";

type CustomerHandlers = CMSOperationHandlers<typeof cmsOperations>["customers"];

export const customerHandlers: CustomerHandlers = {
  async completeProfile({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const customer = await req.payload.update({
      collection: "customers",
      data: {
        // Absent leaves the address as it is; an empty field takes it off.
        ...(input.email === undefined ? {} : { email: input.email || null, }),
        firstName: input.firstName,
        lastName: input.lastName,
      },
      id: input.customerId,
      overrideAccess: false,
      req,
      user: req.user,
    });

    return {
      customerId: customer.id,
      fullName: `${input.firstName} ${input.lastName}`.trim(),
    };
  },

  async getSessionProfile({ errors, input, req, }) {
    const customer = await requireCustomer(req, errors, input.customerId);

    return {
      displayName: customerDisplayName(customer),
      email: customer.email ?? null,
      firstName: customer.firstName ?? null,
      hasPassword: Boolean(customer.passwordHash),
      lastName: customer.lastName ?? null,
      phone: customer.phone,
      profileComplete: isCustomerProfileComplete(customer),
      userId: customer.id,
    };
  },

  async createAddress({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customer);
    const address = await req.payload.create({
      collection: "addresses",
      data: {
        ...toAddressData(input),
        addressLine: input.addressLine,
        city: input.city,
        customer: Number(input.customer),
      },
      overrideAccess: false,
      req,
      user: req.user,
    });

    return toAddress(address);
  },

  async listAddresses({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const result = await req.payload.find({
      collection: "addresses",
      depth: 0,
      limit: 100,
      overrideAccess: false,
      req,
      sort: "-isDefault",
      where: { customer: { equals: input.customerId, }, },
    });

    return result.docs.map(toAddress);
  },

  async removeAddress({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const address = await req.payload.findByID({
      collection: "addresses",
      depth: 0,
      id: input.addressId,
      overrideAccess: false,
      req,
    });
    const customerId = typeof address.customer === "number"
      ? address.customer
      : address.customer.id;

    if (String(customerId) !== String(input.customerId)) throw errors.FORBIDDEN();

    await req.payload.delete({
      collection: "addresses",
      id: input.addressId,
      overrideAccess: false,
      req,
      user: req.user,
    });

    return { removed: true, };
  },

  async setDefaultAddress({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);

    return withTransaction(req, async () => {
      const target = await req.payload.findByID({
        collection: "addresses",
        depth: 0,
        id: input.addressId,
        overrideAccess: false,
        req,
      });
      const customerId = typeof target.customer === "number"
        ? target.customer
        : target.customer.id;

      if (String(customerId) !== String(input.customerId)) throw errors.FORBIDDEN();

      await req.payload.update({
        collection: "addresses",
        data: { isDefault: false, },
        overrideAccess: false,
        req,
        user: req.user,
        where: {
          and: [
            { customer: { equals: input.customerId, }, },
            { id: { not_equals: input.addressId, }, }
          ],
        },
      });
      await req.payload.update({
        collection: "addresses",
        data: { isDefault: true, },
        id: input.addressId,
        overrideAccess: false,
        req,
        user: req.user,
      });

      return { addressId: input.addressId, };
    });
  },

  async updateAddress({ errors, input, req, }) {
    await requireCustomer(req, errors, input.customerId);
    const existing = await req.payload.findByID({
      collection: "addresses",
      depth: 0,
      id: input.addressId,
      overrideAccess: false,
      req,
    });
    const customerId = typeof existing.customer === "number"
      ? existing.customer
      : existing.customer.id;

    if (String(customerId) !== String(input.customerId)) throw errors.FORBIDDEN();

    const updated = await req.payload.update({
      collection: "addresses",
      data: toAddressData(input.data),
      id: input.addressId,
      overrideAccess: false,
      req,
      user: req.user,
    });

    return toAddress(updated);
  },
};
