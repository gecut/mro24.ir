import type { GlobalConfig } from "payload";

import { contactInfoEntity } from "@repo/schema/content/contact-info";

import { contactInfoTags, revalidator } from "@/modules/integration";
import { publicRead, staffOnly } from "@/shared/lib";
import { payloadFields } from "@nexload-sdk/payload-schema/payload";

export const ContactInfoGlobal: GlobalConfig = {
  slug: "contact-info",
  label: "اطلاعات تماس",
  access: { read: publicRead, update: staffOnly },
  admin: {
    description: "شماره‌ها، ساعت کار و نشانی فروشگاه در پایین سایت و صفحه تماس. هر کدام خالی باشد، دیده نمی‌شود.",
  },
  fields: payloadFields(contactInfoEntity).all(),
  hooks: revalidator.globalHooks("contact-info", { tags: contactInfoTags, },),
};
