import { BookBookmark } from "@solar-icons/react-perf/category/school/Linear";
import Link from "next/link";

import { BRAND_NAME, siteAssets } from "@/shared/lib";
import { SectionHeader, StaticImage } from "@/shared/ui";

/** The story of the shop beside one square picture (`siteAssets.about`). */
export function AboutSection() {
  return (
    <section
      className="site-container py-section scroll-mt-header"
      id="about"
    >
      <div className="bg-surface-secondary rounded-surface gap-block flex flex-col-reverse items-center p-6 md:p-block lg:flex-row">
      <div className="flex-1">
        <SectionHeader
          description={`${BRAND_NAME} را ساختیم تا خرید ساده و بی‌دغدغه باشد. برای هر کالا، جزئیات، موجودی واقعی و قیمت را کنار هم می‌بینید؛ این‌طوری پیش از خرید می‌دانید چه چیزی و با چه مبلغی به دستتان می‌رسد.`}
          size="large"
          title="جایی برای انتخاب مطمئن، از دیدن کالا تا رسیدن آن"
        />
        <Link
          className="bg-surface text-accent pointer-fine:hover:bg-surface-tertiary min-h-control rounded-soft focus-visible:outline-accent duration-fast ease-standard mt-7 inline-flex items-center gap-2 px-5 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          href="/about-us"
        >
          <BookBookmark className="size-5" />
          داستان {BRAND_NAME}
        </Link>
      </div>

      <div className="w-full max-w-sm lg:w-4/12">
        <StaticImage
          alt=""
          className="h-auto w-full"
          height={1080}
          sizes="(min-width: 1024px) 33vw, 24rem"
          src={siteAssets.about}
          width={1080}
        />
      </div>
      </div>
    </section>
  );
}
