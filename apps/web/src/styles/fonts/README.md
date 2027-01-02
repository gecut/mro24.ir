# The font of the shop

The shop uses Peyda, and no other font. Its nine files stand in this folder, in the repository, so a build downloads no font.

The pages load four of them, each preloaded:

- `peyda-regular.woff2` (400)
- `peyda-bold.woff2` (700)
- `peyda-extrabold.woff2` (800)
- `peyda-black.woff2` (900)

A text with `font-medium` or `font-semibold` is drawn with the nearest of the four. The other five files are kept for later
use: each weight that a page loads slows its first paint. The list of loaded files is in
`src/modules/site-chrome/_peyda-font.constants.ts`.
