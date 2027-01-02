# Web design system

This is the one design guideline for `apps/web`, a Persian RTL shop on HeroUI React 3.2.8 and Tailwind CSS 4.

## The demo is the source

The approved demo decides every page: `docs/demo-archive` at commit `85988b8` of this repository. Before you change a page, open the same page of the demo and copy its classes.

- **Add nothing that the demo lacks**: no page, section, filter, sort or button. Where the demo opens a modal, the shop opens a modal.
- What the shop has beside the demo is this list, settled by the owner on 2026-12-31: paying again for an unpaid order, the message of a failed payment, cancelling an order and returning goods as sheets of the order card, the bank account for a refund, terms and privacy, the error pages, the preview for the panel and the page of a suspended licence. A new entry needs the owner.
- An empty text of the panel hides its part of the page. Nothing invents a review, a promotion or a contact detail.

## Tokens

All tokens stand in `apps/web/src/styles/globals.css`, value for value those of the demo. When this file and the stylesheet differ, the stylesheet wins and this file must be corrected.

| Token | Value | Role |
| --- | --- | --- |
| `--background` | `#ffffff` | The page, pure white in every state. There is no dark mode |
| `--foreground`, `--muted` | `#111111`, `#52525b` | Text and secondary text |
| `--brand` (`--primary`, `--accent`) | `#0c7e52` | The main action, the chosen state, prices, focus |
| `--secondary` | `#111111` | The second button |
| `--default`, `--surface` | `#f4f4f5` | Panels, cards and neutral controls, often as `bg-default/60` |
| `--ink-deep` | `#000000` | Footer and bottom navigation |
| `--event` | `#efb13b` | The gold that the panel uses for waiting work |
| `--radius` | `0.75rem` | Buttons and fields. Panels use `rounded-3xl` and the radii of the demo |

`--brand` and `--event` also stand in `shopIdentity.colors`, and `pnpm brand:check` compares them. The sale red of a discount and of the count on the cart is `bg-red-600` of the demo.

The type sizes are the classes of the demo (`text-xs` to `text-3xl`, `font-bold`, `font-extrabold`, `font-black`); there are no `type-*` steps. The one font is Peyda, loaded in 400, 700, 800 and 900 from files in the repository ([which](../../apps/web/src/styles/fonts/README.md)). Code names neither: use `--font-sans`.

`apps/web/src/styles/heroui.css` is generated: it imports only the HeroUI component styles in use. Run `pnpm --filter web styles:build` after the first use, or the last removal, of a component. The web lint fails when the file does not match.

## Parts to use

| Part of `shared/ui` | For |
| --- | --- |
| `BottomSheet` | Every modal: a sheet from the bottom on a phone, a dialog on a computer |
| `showToast` | The answer to an action. It stands below the bar of the site: a new bar at the top of the screen gets `data-site-bar` |
| `SectionHeading`, `Breadcrumb`, `Pagination` | The heading, the path and the pages of a list |
| `Price`, `Money`, `TomanIcon` | An amount. Never write one by hand |
| `QuantityCounter` | The count of a product |
| `CdnImage`, `StaticImage` | A picture of the CMS, a picture of the shop |
| `RouteLoading`, `RouteError` | A page that loads, a page that failed |

HeroUI gives every icon in a button one size; `globals.css` lets an icon with its own `size` keep it. Add a row there for a size that is new.

## RTL

The storefront is RTL-only. Use logical properties only: `ps-*`, `pe-*`, `ms-*`, `me-*`, `inset-s-*`, `inset-e-*`, `text-start`, `text-end`, `border-s`, `border-e`, `rounded-s-*`, `rounded-e-*`, and in CSS `padding-inline-start`, `margin-inline-end`, `inset-inline-start`. Never write `pl-`, `pr-`, `ml-`, `mr-`, `left-`, `right-`, `text-left`, `text-right`, `border-l`, `border-r`, `rounded-l-*`, `rounded-r-*`, or the CSS properties `padding-left`, `margin-right`, `left`, `right`.

When converting existing physical classes, keep the rendering unchanged: in RTL the physical left is the logical end. Outside a `dir="ltr"` subtree, `left`→`inset-e`, `right`→`inset-s`, `pl`→`pe`, `pr`→`ps`, `ml`→`me`, `mr`→`ms`, `text-left`→`text-end`, `text-right`→`text-start`, `border-l`→`border-e`, `border-r`→`border-s`, and the same for `rounded-*`. Inside a `dir="ltr"` subtree (mobile numbers, card numbers, code) use the literal mapping (`pl`→`ps`). Use `inset-s-*` and `inset-e-*`, not `start-*` and `end-*`. Physical gradients (`bg-gradient-to-r`) are not scanned.

To show an LTR value (mobile, order number, code) inside RTL text, give its element `dir="ltr"`. Every other number goes through `formatNumber` for Persian digits. The pin and the buttons on the map keep physical directions, because the map draws left to right.

## Icons

Use one set: `@solar-icons/react-perf`, imported per category (`@solar-icons/react-perf/category/<category>/Linear`). Bold stands only where the demo has it: stars, a chosen heart, the pin. A decorative icon gets `aria-hidden`; a control that shows only an icon gets an accessible name.

## Images

- Preload only what can be the LCP: the largest image above the fold gets `preload`, and nothing else on that page. A product listing preloads the photos of its first two cards (`preloadedCardCount` in `product-grid.comp.tsx`), the first row of a phone.
- Sources, sizes and formats: `docs/architecture/IMAGE-GUIDELINES.md`.
- Every `fill` image has a `sizes` attribute that matches its rendered width at each breakpoint (for example `sizes="(width >= 48rem) 33vw, 100vw"`). A `fill` image without `sizes` downloads the full-width variant.
- A decorative image has `alt=""`; a product or content image has a Persian `alt` that describes it.

## Loading states

- A skeleton has the frame of its page, so nothing moves when the content arrives. The first block of both carries `data-page-frame`, and a browser test compares them.
- Shapes are fills with `motion-safe:animate-pulse` and `aria-hidden`; one `sr-only` sentence with `role="status"` says what loads.

## Press and entrance

- Every link and button answers while it is pressed: `scale: 0.97` in 160 ms. A link in a line of text, and every control with reduced motion, fades to `opacity: 0.6` instead. One rule in `styles/globals.css` does it; a control needs no class.
- `data-press` has two values. `text`: a link in running text or in a list of words, which fades and does not shrink; no class tells a text link from a box. `own`: a control that draws its own answer or has none to give (the heart, the bell, a slide that is dragged, a question of the FAQ); HeroUI buttons have their own too and need no mark.
- A class that names its own transition names `scale` too.
- No section fades or slides in. A page is there at once, and again on Back.

## What the check refuses

`scripts/check-design-tokens.mjs` scans `apps/web/src` without its tests, and the theme of the panel.

| Rule | Refused |
| --- | --- |
| `arbitrary-shadow` | `shadow-[…]` |
| `resting-shadow` | A shadow on something that does not float |
| `decorative-border` | A border, divider or ring that is no focus ring |
| `physical-direction` | `pl-`, `mr-`, `left-`, `text-right` and the like |
| `raw-icon` | `✓ ← → ✕ ×` as text |
| `motion-guard` | `animate-*` without `motion-safe:` |
| `important`, `raw-colour` | In the theme of the panel only |

`scripts/design-token-allowlist.json` counts the exceptions of each file. They come from the demo: the lines of the invoice, the ring of the chosen address, the map, the sheet. Raise a count by hand only when the demo has the class. A file below its count fails too: run `node scripts/check-design-tokens.mjs --update`.
