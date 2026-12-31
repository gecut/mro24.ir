import localFont from "next/font/local";

/**
 * The font of the shop. Its files are not in the repository (src/styles/fonts/README.md), so only `next.config.ts` leads here,
 * when they exist. Only the weights of the type steps in globals.css: each file is preloaded, so a new weight slows the
 * first paint.
 */
export const shopFont = localFont({
  display: "swap",
  src: [
    { path: "../../styles/fonts/peyda-regular.woff2", style: "normal", weight: "400" },
    { path: "../../styles/fonts/peyda-bold.woff2", style: "normal", weight: "700" },
    { path: "../../styles/fonts/peyda-extrabold.woff2", style: "normal", weight: "800" },
    { path: "../../styles/fonts/peyda-black.woff2", style: "normal", weight: "900" },
  ],
  variable: "--font-shop",
});
