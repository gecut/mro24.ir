import type { PayloadRequest, RequiredDataFromCollectionSlug } from "payload";

import { type cmsOperations } from "@repo/contracts/cms";

import type { CMSOperationHandlers } from "@nexload-sdk/payload-operations/server";

import { withTransaction } from "@nexload-sdk/payload-hooks";

type InquiryHandlers = CMSOperationHandlers<typeof cmsOperations>["inquiries"];

/** Creates the inquiry and its `inquiry.submitted` outbox row in one transaction. */
async function submitInquiry(
  req: PayloadRequest,
  data: RequiredDataFromCollectionSlug<"inquiries">,
): Promise<{ inquiryId: number; received: true }> {
  return withTransaction(req, async () => {
    const inquiry = await req.payload.create({
      collection: "inquiries",
      data,
      overrideAccess: false,
      req,
      user: req.user,
    });

    await req.payload.create({
      collection: "outbox-events",
      data: {
        aggregate: "inquiry",
        aggregateId: String(inquiry.id),
        nextAttemptAt: new Date().toISOString(),
        payload: { inquiryId: inquiry.id, },
        status: "pending",
        type: "inquiry.submitted",
      },
      overrideAccess: false,
      req,
      user: req.user,
    });

    return { inquiryId: inquiry.id, received: true, };
  });
}

export const inquiryHandlers: InquiryHandlers = {
  async submitContact({ input, req, }) {
    return submitInquiry(req, {
      fullName: input.fullName,
      message: input.message,
      phone: input.phone,
      status: "new",
    });
  },
};
