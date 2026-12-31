"use client";

import { Star as StarBold } from "@solar-icons/react-perf/category/like/Bold";
import { Star as StarLinear } from "@solar-icons/react-perf/category/like/Linear";

import { formatNumber } from "@/shared/lib";

import { type ReviewRating, reviewRatings } from "./_bounds.constants";

type RatingInputProps = {
  buttonClassName: string;
  /** Of a star, in pixels. */
  iconSize: number;
  label: string;
  onChange: (rating: ReviewRating) => void;
  rating: ReviewRating;
};

export function RatingInput({ buttonClassName, iconSize, label, onChange, rating }: RatingInputProps) {
  return (
    <div aria-label={label} className="flex items-center gap-1" role="group">
      {reviewRatings.map((value) => (
        <button
          key={value}
          aria-label={`${formatNumber(value)} ستاره`}
          aria-pressed={value === rating}
          className={`flex cursor-pointer items-center justify-center bg-transparent p-0 transition-transform hover:scale-110 active:scale-95 ${buttonClassName}`}
          onClick={() => onChange(value)}
          type="button"
        >
          {value <= rating
            ? <StarBold className="text-primary" size={iconSize} />
            : <StarLinear className="text-muted/60 hover:text-primary" size={iconSize} />}
        </button>
      ))}
    </div>
  );
}
