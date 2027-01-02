import { AltArrowLeft } from "@solar-icons/react-perf/category/arrows/Linear";
import Link from "next/link";

import { phoneHref, phoneText } from "@/modules/content/features";
import { getSiteChrome } from "@/modules/content/server";
import { BRAND_NAME } from "@/shared/lib";
import { Breadcrumb, SectionHeading } from "@/shared/ui";

import { ContactForm } from "./contact-form.comp.client";

const dots =
  "radial-gradient(circle at 20% 25%, #ffffff 1px, transparent 1px), radial-gradient(circle at 80% 70%, #ffffff 1px, transparent 1px)";

function ContactRow({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <p>
      <span className="font-bold text-foreground">{label}: </span>
      {children}
    </p>
  );
}

/** The contact details, the green panel and the form. What staff left empty is not drawn. */
export async function ContactPage() {
  const { contactInfo } = await getSiteChrome();
  const { address, email, hours, mobile, phone, promo } = contactInfo;
  const phones = [phone, mobile].filter((value) => value !== null);
  const hasDetails = phones.length > 0 || [address, email, hours].some((value) => value !== null);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pb-8 sm:px-6">
      <Breadcrumb items={[{ href: "/", label: "خانه" }, { label: "تماس با ما" }]} />

      <SectionHeading as="h1" title={`تماس با هایپرمارکت ${BRAND_NAME}`} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {hasDetails || promo ? (
          <div className="flex flex-col gap-6 lg:col-span-5">
            {hasDetails ? (
              <div className="space-y-4 rounded-3xl bg-default/60 p-6">
                <h2 className="text-lg font-black text-foreground">اطلاعات تماس</h2>
                <div className="space-y-3 text-sm text-muted">
                  {phones.length > 0 ? (
                    <ContactRow label="شماره تلفن">
                      {phones.map((value, index) => (
                        <span key={value}>
                          {index > 0 ? "، " : null}
                          <a className="inline-flex tabular-nums" data-press="text" dir="ltr" href={phoneHref(value)}>
                            {phoneText(value)}
                          </a>
                        </span>
                      ))}
                    </ContactRow>
                  ) : null}
                  {email === null ? null : <ContactRow label="ایمیل">{email}</ContactRow>}
                  {hours === null ? null : <ContactRow label="ساعات کاری">{hours}</ContactRow>}
                  {address === null ? null : <ContactRow label="آدرس فروشگاه">{address}</ContactRow>}
                </div>
              </div>
            ) : null}

            {promo ? (
              <div className="relative flex flex-1 flex-col justify-between gap-4 overflow-hidden rounded-3xl bg-primary p-6 text-right text-primary-foreground">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-15"
                  style={{ backgroundImage: dots, backgroundSize: "24px 24px" }}
                />

                <div className="relative z-10 space-y-2.5">
                  <h3 className="text-base font-black leading-snug sm:text-lg">{promo.title}</h3>
                  {promo.text === null ? null : (
                    <p className="text-xs leading-relaxed text-primary-foreground/85">{promo.text}</p>
                  )}
                </div>

                <div className="relative z-10 pt-1">
                  <Link
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-background px-4 py-2 text-xs font-extrabold text-primary transition-colors hover:bg-surface"
                    href="/shop"
                  >
                    <span>مشاهده محصولات و خرید</span>
                    <AltArrowLeft size={15} />
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className={`flex ${hasDetails || promo ? "lg:col-span-7" : "lg:col-span-12"}`}>
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
