# The font of the shop

The shop uses Peyda. Its licence does not allow a public copy, so the four files are not in this repository and Git ignores
them. Without them the site builds and runs with Vazirmatn (SIL Open Font License), which the build loads from Google Fonts.

To build with Peyda, get the licensed files from the owner and put them here **before** `next build` or `next dev` starts:

- `peyda-regular.woff2` (400)
- `peyda-bold.woff2` (700)
- `peyda-extrabold.woff2` (800)
- `peyda-black.woff2` (900)

`next.config.ts` looks for all four when it starts and picks `_peyda-font.constants.ts` or `_free-font.constants.ts` in `src/modules/site-chrome`. The image of
the web app is built from a checkout, so a workflow that publishes it has to fetch the files from a private place first.
