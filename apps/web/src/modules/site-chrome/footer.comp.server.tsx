import Image from "next/image";

import type { SiteChrome } from "@/modules/content/server";

import { TrustBadges } from "@/modules/content";
import { legalPagePath, phoneHref, phoneText } from "@/modules/content/features";
import { fallbackSiteChrome, getSiteChrome } from "@/modules/content/server";
import { BRAND_NAME, brandAssets, siteAssets } from "@/shared/lib";
import { IntentLink, StaticImage } from "@/shared/ui";

import { FooterFrame } from "./_footer-frame.comp.client";

const linkColumns = [
  {
    heading: "دسترسی سریع",
    links: [
      ["صفحه خانه", "/"],
      ["محصولات فروشگاه", "/shop"],
      ["مقالات و مجله", "/blogs"],
      ["تماس با ما", "/contact"],
    ],
  },
  {
    heading: "خدمات مشتریان",
    links: [
      ["سبد خرید", "/cart"],
      ["تسویه‌حساب", "/checkout"],
      ["داشبورد کاربری و پیگیری سفارش", "/profile"],
      ["ورود با شماره موبایل", "/auth"],
    ],
  },
] as const;

/** Reads the cached site chrome itself, so the layout never waits for content. */
export async function Footer() {
  return <FooterView chrome={await getSiteChrome()} />;
}

/** The footer while the site chrome loads: no contact details, legal links or badges. */
export function FooterFallback() {
  return <FooterView chrome={fallbackSiteChrome} />;
}

function PhoneRow({ label, value }: { label: string; value: null | string }) {
  return value === null ? null : (
    <li>
      {label}:{" "}
      <a className="inline-flex tabular-nums transition-colors hover:text-white" data-press="text" dir="ltr" href={phoneHref(value)}>
        {phoneText(value)}
      </a>
    </li>
  );
}

export function FooterView({ chrome }: { chrome: SiteChrome }) {
  const { contactInfo, legalLinks, trust } = chrome;
  const { address, email, hours, mobile, phone } = contactInfo;
  const hasContact = [address, email, hours, mobile, phone].some((value) => value !== null);

  return (
    <FooterFrame>
      <footer className="mt-20 w-full bg-black px-8 py-24 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 text-center sm:grid-cols-2 sm:px-6 sm:text-right lg:grid-cols-4">
          <div className="flex flex-col items-center space-y-4 sm:items-start">
            <IntentLink
              className="inline-flex flex-col items-center gap-3 transition-opacity hover:opacity-85 sm:flex-row"
              href="/"
              idle="nothing"
            >
              <div className="flex items-center gap-3">
                <StaticImage
                  alt="لوگوی پایلوت"
                  className="size-14 shrink-0 rounded-xl object-contain sm:size-16"
                  height={64}
                  src={siteAssets.pilotLogo}
                  width={64}
                />
                <Image
                  alt={`لوگوی ${BRAND_NAME}`}
                  className="size-12 shrink-0 object-contain"
                  height={48}
                  src={brandAssets.logo}
                  unoptimized
                  width={48}
                />
              </div>
              <span className="inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-black text-primary-foreground">
                هایپرمارکت {BRAND_NAME}
              </span>
            </IntentLink>
            <p className="text-xs leading-relaxed text-white/75">
              فروشگاه اینترنتی هایپرمارکتی تک‌فروشنده با عرضه مستقیم اقلام تازه، ارسال سریع در زنجیره سرد و پیگیری شفاف سفارش‌ها.
            </p>
            <TrustBadges trust={trust} />
          </div>

          {linkColumns.map(({ heading, links }) => (
            <div key={heading} className="flex flex-col items-center space-y-3 sm:items-start">
              <h3 className="text-sm font-extrabold text-white">{heading}</h3>
              <ul className="space-y-2.5 text-xs font-medium text-white/75">
                {links.map(([label, href]) => (
                  <li key={href}>
                    <IntentLink className="transition-colors hover:text-white" data-press="text" href={href} idle="nothing">
                      {label}
                    </IntentLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {hasContact ? (
            <div className="flex flex-col items-center space-y-3 sm:items-start">
              <h3 className="text-sm font-extrabold text-white">اطلاعات تماس</h3>
              <ul className="space-y-2.5 text-xs text-white/75">
                <PhoneRow label="تلفن ثابت" value={phone} />
                <PhoneRow label="تلفن همراه" value={mobile} />
                {hours === null ? null : <li>ساعات پاسخگویی: {hours}</li>}
                {email === null ? null : <li>ایمیل: {email}</li>}
                {address === null ? null : <li>نشانی: {address}</li>}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="bg-black py-6">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-center text-xs text-white sm:flex-row sm:px-6 sm:text-right">
            <span className="font-bold">تمامی حقوق برای فروشگاه اینترنتی {BRAND_NAME} محفوظ است.</span>
            {legalLinks.length > 0 ? (
              // On a phone they stand above the line: the bar with the row of the cart covers the very end of the page.
              <span className="order-first flex items-center gap-4 text-white/75 sm:order-none">
                {legalLinks.map(({ key, title }) => (
                  <IntentLink key={key} className="transition-colors hover:text-white" data-press="text" href={legalPagePath(key)} idle="nothing">
                    {title}
                  </IntentLink>
                ))}
              </span>
            ) : null}
          </div>
        </div>
      </footer>
    </FooterFrame>
  );
}
