/** The price filter as the slider shows it, in Toman. */
export type PriceScale = { maximum: number; step: number };

const step = 10_000;
const roundTo = 50_000;
const smallestMaximum = 100_000;

/** From nothing to a round price above the most expensive product. */
export function priceScale(highestPrice: number): PriceScale {
  return { maximum: Math.max(smallestMaximum, Math.ceil(highestPrice / roundTo) * roundTo), step };
}

export type PriceRange = { max: null | number; min: null | number };

/** Where the two ends of the slider stand. An absent price is an end of the scale. */
export function sliderPrices({ max, min }: PriceRange, { maximum }: PriceScale): [number, number] {
  return [Math.min(min ?? 0, maximum), Math.min(max ?? maximum, maximum)];
}

/** The other way round: an end of the scale is no limit. */
export function chosenPrices([from, to]: readonly [number, number], { maximum }: PriceScale): PriceRange {
  return { max: to >= maximum ? null : to, min: from <= 0 ? null : from };
}
