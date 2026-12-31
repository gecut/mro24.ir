"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const HIDDEN_FOOTER_PATHS = ["/cart", "/checkout"];

export function Footer() {
  const pathname = usePathname();
  const isHidden = HIDDEN_FOOTER_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (isHidden) return null;

  return (
    <footer className="mt-20 w-full bg-black text-white py-24 px-8">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 text-center sm:grid-cols-2 sm:px-6 sm:text-right lg:grid-cols-4">
        <div className="flex flex-col items-center space-y-4 sm:items-start">
          <Link
            href="/"
            className="inline-flex flex-col items-center gap-3 transition-opacity hover:opacity-85 sm:flex-row"
          >
            <div className="flex items-center gap-3">
              <Image
                src="/images/pilot.PNG"
                alt="لوگوی پایلوت"
                width={64}
                height={64}
                className="size-14 shrink-0 rounded-xl object-contain sm:size-16"
              />
              <Image
                src="/images/mro-logo.png"
                alt="لوگوی مستر اُ"
                width={48}
                height={48}
                className="size-12 shrink-0 object-contain"
              />
            </div>
            <span className="inline-block rounded-xl bg-primary px-4 py-2 text-sm font-black text-primary-foreground">
              هایپرمارکت مستر اُ
            </span>
          </Link>
          <p className="text-xs leading-relaxed text-white/75">
            فروشگاه اینترنتی هایپرمارکتی تک‌فروشنده با عرضه مستقیم اقلام تازه،
            ارسال سریع در زنجیره سرد و پیگیری شفاف سفارش‌ها.
          </p>
        </div>

        <div className="flex flex-col items-center space-y-3 sm:items-start">
          <h3 className="text-sm font-extrabold text-white">دسترسی سریع</h3>
          <ul className="space-y-2.5 text-xs font-medium text-white/75">
            <li>
              <Link href="/" className="transition-colors hover:text-white">
                صفحه خانه
              </Link>
            </li>
            <li>
              <Link
                href="/products"
                className="transition-colors hover:text-white"
              >
                محصولات فروشگاه
              </Link>
            </li>
            <li>
              <Link
                href="/articles"
                className="transition-colors hover:text-white"
              >
                مقالات و مجله
              </Link>
            </li>
            <li>
              <Link
                href="/contact"
                className="transition-colors hover:text-white"
              >
                تماس با ما
              </Link>
            </li>
          </ul>
        </div>

        <div className="flex flex-col items-center space-y-3 sm:items-start">
          <h3 className="text-sm font-extrabold text-white">خدمات مشتریان</h3>
          <ul className="space-y-2.5 text-xs font-medium text-white/75">
            <li>
              <Link href="/cart" className="transition-colors hover:text-white">
                سبد خرید
              </Link>
            </li>
            <li>
              <Link
                href="/checkout"
                className="transition-colors hover:text-white"
              >
                تسویه‌حساب
              </Link>
            </li>
            <li>
              <Link
                href="/dashboard"
                className="transition-colors hover:text-white"
              >
                داشبورد کاربری و پیگیری سفارش
              </Link>
            </li>
            <li>
              <Link href="/auth" className="transition-colors hover:text-white">
                ورود با شماره موبایل
              </Link>
            </li>
          </ul>
        </div>

        <div className="flex flex-col items-center space-y-3 sm:items-start">
          <h3 className="text-sm font-extrabold text-white">اطلاعات تماس</h3>
          <ul className="space-y-2.5 text-xs text-white/75">
            <li>
              تلفن ثابت:{" "}
              <a
                href="tel:00000000"
                dir="ltr"
                className="inline-block tabular-nums transition-colors hover:text-white"
              >
                ۰۰۰۰۰۰۰۰
              </a>
            </li>
            <li>
              تلفن همراه:{" "}
              <a
                href="tel:09120000000"
                dir="ltr"
                className="inline-block tabular-nums transition-colors hover:text-white"
              >
                ۰۹۱۲۰۰۰۰۰۰۰
              </a>
            </li>
            <li>ساعات پاسخگویی: همه‌روزه ۸ تا ۲۲</li>
            <li>ایمیل: support@example.com</li>
            <li>نشانی: تهران، سعادت‌آباد، خیابان نمونه، پلاک ۰</li>
          </ul>
        </div>
      </div>

      <div className="bg-black py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-center text-xs text-white sm:flex-row sm:px-6 sm:text-right">
          <span className="font-bold">
            تمامی حقوق برای فروشگاه اینترنتی مستر اُ محفوظ است.
          </span>
        </div>
      </div>
    </footer>
  );
}
