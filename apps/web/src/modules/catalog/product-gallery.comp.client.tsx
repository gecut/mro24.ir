"use client";

import type { ReactNode } from "react";

import { Button } from "@heroui/react";
import {
  AltArrowLeft,
  AltArrowRight,
} from "@solar-icons/react-perf/category/arrows/Linear";
import { Magnifer } from "@solar-icons/react-perf/category/search/Linear";
import Fade from "embla-carousel-fade";
import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useState } from "react";

import { formatNumber } from "@/shared/lib";
import { CdnImage, LatePart } from "@/shared/ui";

import type { AwaitedProduct } from "./awaited.types";

import { galleryImageLabel } from "./_gallery-label.util";

// Closed when the page opens, so it comes after the page or with the first opening.
const loadLightbox = () => import("./_gallery-lightbox.comp.client").then((module) => module.ProductGalleryLightbox);

type Gallery = AwaitedProduct["gallery"];

export type ProductGalleryProps = {
  /** Over the corner of the picture, for example the percent of a sale. */
  badge?: ReactNode;
  gallery: Gallery;
  title?: string;
};

export function ProductGallery({ badge, gallery, title }: ProductGalleryProps) {
  const [viewportRef, api] = useEmblaCarousel(
    {
      direction: "rtl",
      loop: gallery.length > 1,
    },
    [Fade()],
  );
  const [selected, setSelected] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  const sync = useCallback(
    () => setSelected(api?.selectedScrollSnap() ?? 0),
    [api],
  );

  useEffect(() => {
    if (!api) return;
    api.on("select", sync);
    api.on("reInit", sync);

    return () => {
      api.off("select", sync);
      api.off("reInit", sync);
    };
  }, [api, sync]);

  if (gallery.length === 0) {
    return (
      <div className="bg-accent/5 rounded-card relative aspect-4/3 overflow-hidden">
        <CdnImage alt={title ?? "محصول"} fallbackType="product" fill media={null} sizes="100vw" />
        {badge}
      </div>
    );
  }

  return (
    <section aria-label="گالری تصاویر محصول" className="relative">
      <p aria-live="polite" className="sr-only">
        تصویر {formatNumber(selected + 1)} از {formatNumber(gallery.length)}
      </p>

      <div className="bg-accent/5 group rounded-card relative aspect-4/3 overflow-hidden">
        <div ref={viewportRef} className="size-full overflow-hidden">
          <div className="flex size-full touch-pan-y">
            {gallery.map((image, index) => (
              <div
                key={String(image.id)}
                aria-label={galleryImageLabel(index, gallery.length)}
                aria-roledescription="اسلاید"
                role="group"
                className="relative size-full min-w-0 flex-[0_0_100%] cursor-zoom-in overflow-hidden"
                onClick={() => setIsZoomOpen(true)}
              >
                <CdnImage
                  alt={image.alt || `${title ?? "محصول"} - تصویر ${index + 1}`}
                  className="duration-slow size-full object-contain p-4 transition-transform motion-safe:group-hover:scale-105"
                  fallbackType="product"
                  fill
                  media={image}
                  preload={index === 0}
                  sizes="(min-width: 1280px) 500px, (min-width: 1024px) 40vw, 100vw"
                  variant="large"
                />
              </div>
            ))}
          </div>
        </div>

        <Button
          aria-label="بزرگ‌نمایی تصویر"
          className="bg-surface/90 text-foreground size-control-sm min-w-control-sm rounded-soft absolute start-3 top-3 backdrop-blur-md"
          isIconOnly
          onPress={() => setIsZoomOpen(true)}
          size="sm"
          variant="secondary"
        >
          <Magnifer className="size-4" />
        </Button>
        {badge}

        {/* Navigation Arrows; a touch visitor can also swipe the stage. The icons are mirrored under */}
        {/* RTL, so «next» on the inline end takes the right arrow to point outward. */}
        {gallery.length > 1 ? (
          <div className="pointer-events-none absolute inset-x-4 inset-y-0 flex items-center justify-between">
            <Button
              aria-label="تصویر بعد"
              className="bg-surface/90 size-control-sm min-w-control-sm rounded-soft pointer-events-auto backdrop-blur-md transition-transform active:scale-95 motion-safe:pointer-fine:hover:scale-105"
              isIconOnly
              onPress={() => api?.scrollNext()}
              variant="secondary"
            >
              <AltArrowRight className="size-5" />
            </Button>
            <Button
              aria-label="تصویر قبل"
              className="bg-surface/90 size-control-sm min-w-control-sm rounded-soft pointer-events-auto backdrop-blur-md transition-transform active:scale-95 motion-safe:pointer-fine:hover:scale-105"
              isIconOnly
              onPress={() => api?.scrollPrev()}
              variant="secondary"
            >
              <AltArrowLeft className="size-5" />
            </Button>
          </div>
        ) : null}

      </div>

      {gallery.length > 1 ? (
        <div className="hide-scrollbar mt-3 flex gap-2 overflow-x-auto p-0.5">
          {gallery.map((image, index) => {
            const isSelected = selected === index;

            return (
              <Button
                key={String(image.id)}
                aria-current={isSelected ? "true" : undefined}
                aria-label={galleryImageLabel(index, gallery.length)}
                className={`rounded-soft duration-fast ease-standard relative h-16 w-20 min-w-20 shrink-0 p-1 transition-colors [--outer-padding:0.25rem] [--outer-radius:var(--radius-soft)] ${isSelected ? "bg-accent" : "bg-surface"}`}
                isIconOnly
                onPress={() => api?.scrollTo(index)}
                type="button"
                variant="ghost"
              >
                <span className="radius-nested bg-surface-secondary relative block size-full overflow-hidden">
                  <CdnImage
                    alt={image.alt || `پیش‌نمایش تصویر ${index + 1}`}
                    className="size-full object-contain p-1"
                    fallbackType="product"
                    fill
                    media={image}
                    sizes="80px"
                    variant="thumbnail"
                  />
                </span>
              </Button>
            );
          })}
        </div>
      ) : null}

      {/* Lightbox / Zoom Modal */}
      <LatePart isOpen={isZoomOpen} load={loadLightbox} onUnavailable={() => setIsZoomOpen(false)}>
        {(ProductGalleryLightbox) => (
          <ProductGalleryLightbox
            gallery={gallery}
            isOpen={isZoomOpen}
            onOpenChange={setIsZoomOpen}
            onSelect={(index) => {
              setSelected(index);
              api?.scrollTo(index);
            }}
            selected={selected}
            title={title}
          />
        )}
      </LatePart>
    </section>
  );
}
