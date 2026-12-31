import { toPersianDigits } from "@nexload-sdk/persian/digits";

import { heroSlideRule } from "./hero-slide.constants";

type PhotoSize = { height: number; width: number };

/** The Persian refusal of a photo for a banner of the home page, or null when the storefront can show it whole and sharp. */
export function heroSlideProblem({ height, width, }: PhotoSize): string | null {
  const { minimumHeight, minimumWidth, ratio, recommendedHeight, recommendedWidth, tolerance, } = heroSlideRule;
  const isLargeEnough = width >= minimumWidth && height >= minimumHeight;
  const isRightShape = Math.abs(width / height / ratio - 1) <= tolerance;

  if (isLargeEnough && isRightShape) return null;

  return toPersianDigits(
    `اندازه این تصویر ${width} در ${height} است و برای بنر مناسب نیست. `
    + `تصویری با اندازه ${recommendedWidth} در ${recommendedHeight} انتخاب کنید.`
  );
}
