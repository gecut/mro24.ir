/** Read by the panel and the storefront, so this module has no imports. */

/** The photos a banner of the home page accepts: the shape of the slider, 21:10, so nothing of a photo is cut off. */
export const heroSlideRule = {
  minimumHeight: 600,
  minimumWidth: 1260,
  ratio: 21 / 10,
  recommendedHeight: 900,
  recommendedWidth: 1890,
  tolerance: 0.03,
} as const;

/** More slides than this are never seen, and each one costs the first page of the shop a photo. */
export const heroSlideLimit = 8;
