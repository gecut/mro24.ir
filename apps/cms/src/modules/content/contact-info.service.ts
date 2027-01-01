import type { PayloadRequest } from "payload";

/** The contact details of the shop; one that staff left empty is null. */
export async function readContactInfo(req: PayloadRequest) {
  const { address, email, hours, mobile, phone, promoText, promoTitle } = await req.payload.findGlobal({
    slug: "contact-info",
    depth: 0,
    overrideAccess: false,
    req,
  });

  return {
    address: address || null,
    email: email || null,
    hours: hours || null,
    mobile: mobile || null,
    phone: phone || null,
    promo: promoTitle ? { text: promoText || null, title: promoTitle } : null,
  };
}
