import {
  HeroShowcaseCarousel,
  type HeroShowcaseSlide,
} from "@/components/features/home/HeroShowcaseCarousel";

const HERO_SLIDES: HeroShowcaseSlide[] = [
  {
    id: "hero-banner-1",
    src: "/images/hero-banner-1.webp",
    alt: "بنر پیشنهادی هایپرمارکت مستر اُ",
  },
  {
    id: "hero-banner-2",
    src: "/images/hero-banner-1.webp",
    alt: "پیشنهاد ویژه خرید آنلاین مستر اُ",
  },
  {
    id: "hero-banner-3",
    src: "/images/hero-banner-1.webp",
    alt: "تخفیف‌های روزانه هایپرمارکت مستر اُ",
  },
];

export function HeroSection() {
  return (
    <section
      aria-label="بنرهای معرفی هایپرمارکت مستر اُ"
      className="section-animate mx-auto max-w-7xl px-4 pt-4 sm:px-6"
    >
      <HeroShowcaseCarousel slides={HERO_SLIDES} />
    </section>
  );
}
