import { AboutMrOSection } from "@/components/features/home/AboutMrOSection";
import { BenefitsSection } from "@/components/features/home/BenefitsSection";
import { FlashOffersSection } from "@/components/features/home/FlashOffersSection";
import { HeroSection } from "@/components/features/home/HeroSection";
import { HomeArticlesSection } from "@/components/features/home/HomeArticlesSection";
import { HomeFeedbackSection } from "@/components/features/home/HomeFeedbackSection";
import { HomeProductsSection } from "@/components/features/home/HomeProductsSection";
import { BestSellersSection } from "@/components/features/home/BestSellersSection";
import { CategoryShowcase } from "@/components/features/products/CategoryShowcase";
import { HOME_FAQS, HOME_TESTIMONIALS, STORE_BENEFITS } from "@/data/home";
import { getPopularArticles } from "@/services/article.service";
import {
  getBestSellerProducts,
  getCategories,
  getFlashOfferProducts,
  getProducts,
} from "@/services/catalog.service";
import { SkeletonDelay } from "@/components/ui/SkeletonDelay";
import { HomeSkeleton } from "@/components/ui/skeletons/HomeSkeleton";

export default function HomePage() {
  const categories = getCategories();
  const allProducts = getProducts();
  const flashOffers = getFlashOfferProducts(10);
  const bestSellers = getBestSellerProducts(10);
  const popularArticles = getPopularArticles(6);
  const totalArticlesCount = getPopularArticles(Infinity).length;

  return (
    <SkeletonDelay skeleton={<HomeSkeleton />}>
      <div className="space-y-8 pb-6 md:space-y-12 lg:space-y-16">
        {/* ۱. هیروسکشن */}
        <HeroSection />

        {/* ۲. مزایا */}
        {/* <BenefitsSection benefits={STORE_BENEFITS} /> */}

        {/* ۲.۵ دسته‌بندی‌های فروشگاه */}
        <CategoryShowcase categories={categories} variant="grid" />

        {/* ۳. محصولات در تخفیف / آفر موقت */}
        <FlashOffersSection products={flashOffers} />

        {/* ۴. لیست محصولات */}
        <HomeProductsSection categories={categories} products={allProducts} />

        {/* ۵. توضیحاتی راجب مستر اُ */}
        <AboutMrOSection />

        {/* ۶. محصولات پرفروش اخیر */}
        <BestSellersSection products={bestSellers} />

        {/* ۶.۵ مجله و کارت مقالات */}
        <HomeArticlesSection
          articles={popularArticles}
          totalArticlesCount={totalArticlesCount}
        />

        {/* ۷ تا ۹. نظرات مشتریان (دو مارکی خلاف جهت)، سوالات متداول و ثبت نظر */}
        <HomeFeedbackSection
          initialReviews={HOME_TESTIMONIALS}
          faqs={HOME_FAQS}
        />
      </div>
    </SkeletonDelay>
  );
}
