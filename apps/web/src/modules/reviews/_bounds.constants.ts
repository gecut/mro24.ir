/** The longest texts of a review. The contract has the same limits, but it would bring a schema library into the page. */
export const reviewLengths = { authorName: 100, body: 2_000, city: 60 } as const;

/** The ratings that a review can give, from the worst to the best. */
export const reviewRatings = [1, 2, 3, 4, 5] as const;

export type ReviewRating = (typeof reviewRatings)[number];

/** What a new form starts with. */
export const firstRating: ReviewRating = 5;
