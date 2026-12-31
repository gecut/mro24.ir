import { Vazirmatn } from "next/font/google";

/** The free font of a build without the Peyda files (src/styles/fonts/README.md). */
export const shopFont = Vazirmatn({
  display: "swap",
  // The Latin file still comes when a page needs it, after what the first paint waits for.
  subsets: ["arabic"],
  variable: "--font-shop",
});
