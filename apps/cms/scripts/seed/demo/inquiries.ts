import type { Where } from "payload";

import type { Inquiry } from "@/generated/payload-types";

import { inquiryHandlers } from "@/modules/inquiries";

import type { SeedRuntime } from "../seed-helpers";
import type { DemoShop } from "./orders";

import { daysBefore, recordSeedAction, SEED_CONTEXT } from "../seed-helpers";
import { calls } from "./operation-calls";
import { playStory } from "./shop-story";

type Answer = { afterHours: number; status: Exclude<Inquiry["status"], "new"> };

const contacts: readonly { answer?: Answer; day: number; fullName: string; message: string; phone: string }[] = [
  { answer: { afterHours: 5, status: "resolved", }, day: 38.3, fullName: "مهدی رحیمی", message: "برای تیم کوه‌نوردی حدود ۴۰ کوله‌پشتی لازم داریم. برای این تعداد قیمت جدا می‌دهید؟", phone: "+989130000201", },
  { answer: { afterHours: 21, status: "resolved", }, day: 16.2, fullName: "الهام پورمحمد", message: "رسید خرید من را برای حسابداری شرکت لازم دارم. از کجا بگیرم؟", phone: "+989130000007", },
  { answer: { afterHours: 3, status: "in-review", }, day: 2.2, fullName: "نسرین فلاح", message: "تی‌شرت اندازه متوسط برای قد ۱۷۵ سانتی‌متر مناسب است؟", phone: "+989130000202", },
  { day: 0.5, fullName: "کامران وفایی", message: "ماگ طوسی کی دوباره موجود می‌شود؟", phone: "+989130000203", },
];

/** Messages of the contact form; some of them answered. */
export async function seedInquiries(runtime: SeedRuntime, shop: DemoShop): Promise<void> {
  for (const { answer, day, ...input } of contacts) {
    const where: Where = { phone: { equals: input.phone, }, };

    if ((await runtime.payload.count({ collection: "inquiries", overrideAccess: true, where, })).totalDocs > 0) continue;
    await playStory(runtime, shop, async (story) => {
      const sentAt = daysBefore(runtime.now, day);
      const { inquiryId } = await story.asApi(sentAt, (req) => inquiryHandlers.submitContact({
        ...calls.submitContact,
        input,
        req,
      }));

      if (!answer) return;
      const { afterHours, status } = answer;

      await story.asStaff(daysBefore(sentAt, -afterHours / 24), shop.support, (req) => req.payload.update({
        collection: "inquiries",
        context: SEED_CONTEXT,
        data: { status, },
        id: inquiryId,
        overrideAccess: false,
        req,
      }));
    });
    recordSeedAction(runtime.summary, "inquiries", "created");
  }
  shop.clock.moveTo(runtime.now);
}
