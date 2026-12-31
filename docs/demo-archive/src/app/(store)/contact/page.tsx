import Link from "next/link";
import {
  AltArrowLeftIcon,
  DeliveryIcon,
  TagPriceIcon,
} from "@solar-icons/react/linear";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ContactForm } from "@/components/features/contact/ContactForm";

// SSG: محتوای ثابت صفحه تماس با ما
export const revalidate = false;

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pb-8 sm:px-6">
      <Breadcrumb
        items={[{ label: "خانه", href: "/" }, { label: "تماس با ما" }]}
      />

      <SectionHeading
        title="تماس با هایپرمارکت مستر اُ"
        subtitle="راه‌های ارتباطی، نشانی شعبه مرکزی و فرم ارتباط با پشتیبانی"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col gap-6 lg:col-span-5">
          <div className="space-y-4 rounded-3xl bg-default/60 p-6">
            <h2 className="text-lg font-black text-foreground">اطلاعات تماس</h2>
            <div className="space-y-3 text-sm text-muted">
              <p>
                <span className="font-bold text-foreground">شماره تلفن: </span>
                ۰۲۱-۰۰۰۰۰۰۰۰
              </p>
              <p>
                <span className="font-bold text-foreground">ایمیل: </span>
                support@example.com
              </p>
              <p>
                <span className="font-bold text-foreground">ساعات کاری: </span>
                همه‌روزه از ۸ صبح تا ۲۲ شب
              </p>
              <p>
                <span className="font-bold text-foreground">
                  آدرس فروشگاه:{" "}
                </span>
                تهران، سعادت‌آباد، خیابان نمونه، پلاک ۰
              </p>
            </div>
          </div>

          <div className="relative flex flex-1 flex-col justify-between gap-4 overflow-hidden rounded-3xl bg-primary p-6 text-right text-primary-foreground">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-15"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 20% 25%, #ffffff 1px, transparent 1px), radial-gradient(circle at 80% 70%, #ffffff 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            />

            <div className="relative z-10 space-y-2.5">
              <h3 className="text-base font-black leading-snug sm:text-lg">
                خرید تازه روزانه با ۱۰٪ تخفیف ویژه سفارش شما
              </h3>

              <p className="text-xs leading-relaxed text-primary-foreground/85">
                اقلام لبنی، میوه دست‌چین و خواربار مستر اُ را با بسته‌بندی
                استاندارد و تحویل سریع زیر ۲ ساعت درب منزل تحویل بگیرید.
              </p>
            </div>

            <div className="relative z-10 pt-1">
              <Link
                href="/products"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-background px-4 py-2 text-xs font-extrabold text-primary transition-colors hover:bg-surface"
              >
                <span>مشاهده محصولات و خرید</span>
                <AltArrowLeftIcon size={15} />
              </Link>
            </div>
          </div>
        </div>

        <div className="flex lg:col-span-7">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
