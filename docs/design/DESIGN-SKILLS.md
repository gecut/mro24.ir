# Design Skills for `apps/web`

This file says which design skills the storefront uses, in which order, what each one decides, and
which rules they serve. `AGENTS.md` §2 routes to the skills; this file is the detail.

The set was chosen from the design work of our other projects, whose repositories are not here. The
reference is Kartbook, whose owner reviewed and approved the design section by section on 2026-12-05
and 2026-12-06. Faralist supplies the commerce limits on motion. Choobinooo (live at `choobino.art`)
is a shop on our stack and a source to imitate for commerce patterns (§6); it is not an authority,
and its own rules do not bind this storefront.

> **The approved demo is the source of the storefront** (owner, 2026-12-31): [DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md#the-demo-is-the-source).
> Where a rule or a pattern below differs from the demo, the demo wins. The skills polish what the demo shows; they add nothing to it.

## 1. Precedence

1. The user's explicit request.
2. The fixed owner rules (§1.1) and the hard rules in `AGENTS.md`, `docs/architecture/SERVICE-BOUNDARIES.md` and
   `docs/architecture/CURRENCY-AND-PRICING.md`.
3. The storefront design authority (§4).
4. `nexload-design` (tokens, RTL geometry, spacing ownership, CSS-system rules).
5. The third-party design skills below.

A third-party skill never overrides 1 to 4. When one disagrees, follow this repository and name the
conflict in the change.

### 1.1 Fixed owner rules

Set by the owner on 2026-12-06. They hold on every page, in every state and in every redesign. No
skill, reference project or later design pass changes them; only the owner can.

1. **The page background is pure white, `#ffffff`, always.** No off-white, tinted or grey canvas, no
   alternating section bands. Colour lives in components (buttons, chips, cards, images) and in the
   green bands that carry products: the timed offers and the `band` variant of the shelves. The
   owner approved such a band on 2026-12-06 and again with the demo of this shop.
2. **There is no dark mode.** One light theme; `color-scheme: light`. No theme switch, no
   `prefers-color-scheme` listener, no `dark:` styles.
3. **The palette must make the site feel alive.** A white page is never a grey page: one saturated
   brand accent and one event colour (§5, Colour and type) give it life, together with real product
   photographs.

Added by the owner on 2026-12-08, after the cart and sign-in redesigns:

4. **No lines and no shadows on resting UI, form fields included.** A field is a grey fill on the
   white page and a white one on its form card, with no edge, no separator beside a prefix or suffix icon and no resting shadow. Only
   the focus ring (2px accent outline) and the floating-layer shadow remain (§5, Depth and shape).
5. **A form sits in one card.** The whole form (title, fields, messages, actions and the links
   under it) is enclosed in one flat card, so the visitor knows where to look. The page around it
   stays white.
6. **Never cold.** A page that is only white and grey has failed rule 3. Every page puts the accent
   somewhere meaningful (a filled action, a brand panel, a selected state, a saving), and the event
   colour marks its moments.

`apps/web/src/styles/globals.css` sets `--background` and `--background-secondary` to `#ffffff`
(2026-12-06), so `bg-background-secondary` can no longer tint a band. The approved accent areas are
the text hero and the green bands of the home page. The footer is black.

Added with the look of this shop on 2026-12-31, from the demo that the owner approved:

7. **Green, black and one red.** The brand green leads. Black is the second button, the counter, the
   bottom navigation and the footer. The sale red marks a discount and the count on the cart, and
   nothing else.

## 2. Installed design skills

| Skill                           | Source                          | Decides                                                                             | Use it when                                                        |
| ------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `nexload-design-context`        | Nexload                         | Validated pre-design context with provenance                                        | Before any new surface, flow or redesign                           |
| `impeccable`                    | `pbakaus/impeccable`            | Surface brief; `shape`, `critique`, `audit`, `polish`, `distill`, `harden`, `adapt` | Every design or redesign task. Spine of the workflow               |
| `frontend-design`               | `anthropics/skills`             | Aesthetic choices inside the committed system                                       | Visual decisions while building a surface                          |
| `nexload-design`                | Nexload                         | Tokens, spacing, radius, surfaces, RTL, zoom, CSS cleanup                           | Any change to rendered visuals or CSS rules                        |
| `heroui-react`                  | HeroUI                          | HeroUI v3 component API and variants                                                | Every control; HeroUI stays the only component system              |
| `emil-design-eng`               | `emilkowalski/skills`           | Press, hover, popover origin, transitions                                           | Interaction polish of one component                                |
| `animate`                       | `emilkowalski/skills`           | Whether to animate, curve, duration, interruption, exit                             | Building one animation                                             |
| `choreograph`                   | `emilkowalski/skills`           | Order, overlap and stillness of a group                                             | Several elements that move together (entrance, stagger, view swap) |
| `review-animations`             | `emilkowalski/skills`           | Pass or fail of motion in a diff                                                    | Every diff that adds or changes motion                             |
| `mobile-native`                 | `emilkowalski/skills`           | Tap highlight, sticky hover, `100dvh`, input zoom, safe areas, `theme-color`        | Every surface; the storefront is phone-first                       |
| `break-ui`                      | `emilkowalski/skills`           | Worst-case data report                                                              | Before merge of a component that renders CMS or user data          |
| `fix-layout-shift`              | `emilkowalski/skills`           | CLS causes and fixes                                                                | Content that jumps on load or after an interaction                 |
| `learn-taste`                   | `emilkowalski/skills`           | Owner corrections into named rules                                                  | After each owner design review                                     |
| `prototype`                     | `emilkowalski/skills`           | Competing variants behind a dev-only picker                                         | Only when explicitly requested                                     |
| `web-design-guidelines`         | `vercel-labs/agent-skills`      | Interface guideline review                                                          | Review of a finished component                                     |
| `accessibility`                 | `addyosmani/web-quality-skills` | WCAG 2.2 audit and fixes                                                            | Review of a finished surface                                       |
| `core-web-vitals`               | `addyosmani/web-quality-skills` | LCP, INP, CLS                                                                       | Performance review of a surface                                    |
| `vercel-react-view-transitions` | `vercel-labs/agent-skills`      | View Transition API                                                                 | Route or state transitions                                         |
| `persian`                       | Nexload                         | Digits, money, dates, text normalization                                            | Every Persian string, price or date                                |

### Removed, not to install again

| Skill                                                                                                       | Reason                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ui-ux-pro-max` and its suite (`banner-design`, `brand`, `design`, `design-system`, `slides`, `ui-styling`) | Generic palettes, fonts and layouts from a lookup table. This is the main source of templated output                                                                            |
| `design-taste-frontend`                                                                                     | Overlaps `impeccable` with opposite defaults: stock stand-in photographs, a hero entrance on every page, shader effects, one section per screen. It also installs a `Stop` hook |

### Not to install

| Skill                                                | Reason                                                                              |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `find-animation-opportunities`, `improve-animations` | Unsolicited motion costs LCP and price readability in a shop (rejected in Faralist) |
| `apple-design`                                       | Mimics iOS chrome and springs; the storefront keeps its own identity                |
| `pick-ui-library`                                    | HeroUI v3 and Tailwind 4 are settled                                                |

## 3. Workflow for a redesign

Run the steps in this order. Each step's output is the next step's input.

1. **Context.** `nexload-design-context` on the surface: real routes, content, products, prices and
   brand evidence. No invented data.
2. **Shape.** `impeccable shape` per surface (home, catalog, product, cart, checkout, account). Use
   `prototype` only when the user asks for competing variants.
3. **Build.** `frontend-design` + `heroui-react` + `nexload-design` + `nexload-way`.
4. **Polish.** `emil-design-eng`; `animate` or `choreograph` where motion earns its place;
   `mobile-native` on every surface.
5. **Gate before merge.** `break-ui`, `review-animations`, `fix-layout-shift`,
   `web-design-guidelines`, `accessibility`, then `impeccable audit` and `polish`. Screenshots at
   320, 390, 768 and 1440 px.
6. **Learn.** After the owner's review, `learn-taste` turns each correction into a rule in
   `docs/design/DESIGN-SYSTEM.md` (a value or a component) or in this file (a principle). A newer rule
   replaces an older one that it contradicts.

`impeccable` runs `.claude/skills/impeccable/scripts/impeccable context` once per session. On first
run the launcher downloads its pinned engine from the `pbakaus/impeccable` GitHub releases and checks
it against `scripts/engine-checksums.txt`.

## 4. Design authority

- `docs/design/DESIGN-SYSTEM.md` and `apps/web/src/styles/globals.css` are the authority. `globals.css`
  is the only token source; the document explains it.
- Two design authorities never stand at once. `impeccable` looks for a PRODUCT.md and a DESIGN.md
  and offers to write them (`init`, `document`). This repository has neither: give it these two files and
  `packages/schema/src/modules/content/shop-identity.constants.ts` instead.

## 5. Rules from the approved designs

These rules come from Kartbook, Faralist and the approved demo of this shop. Where they differ, the
demo won. The owner's review can change any of them. Values stand
in `docs/design/DESIGN-SYSTEM.md`.

### Honesty (anti-slop)

- No invented data: no testimonials, ratings, user counts, press logos, prices or stock levels that
  do not come from the CMS.
- An illustrative sample carries a visible «نمونه» label.
- A heading is the visitor's own short question or task, not the topic restated.
- Under a section heading, one or two sentences. Cut every line nobody would miss.
- One icon set (Solar, `docs/SOLAR_ICONS.md`). No emoji in the interface.

### Colour and type

- The ground is pure white (§1.1). Surfaces that sit on it (cards, image wells, inputs) are light
  neutrals, and they hold content, never a whole section.
- One saturated brand accent carries every filled action and every "this is ours" mark. It is used
  with confidence: strong enough to be seen at once on white.
- Black (`tone-ink`) is the second filled colour of a button. The sale red (`tone-sale`) marks a
  discount and the count on the cart. A thing just added or saved shows it by its state (the button
  turns into the counter), not by a colour of its own.
- One event colour, bright and clearly different from the accent, marks the few moments that are
  neither success nor sale: a sale that ends soon, a payment that is still open. It is never a
  button, a surface or a section.
- Everything else is ink, muted text and light neutrals. No other colour, no decorative
  gradient. Status colours (success, warning, danger) appear only with their status.
- One type family.
- A calm scale: hierarchy comes from weight, colour and space before size. Main headings are one step
  smaller on a phone.
- Persian line height near 1.9 for body text. Persian text is never split into letters for motion,
  and ZWNJ is kept.

### Layout

- One container, one reading measure and one spacing scale on every page.
- Content aligns to the start edge. A section is not centred; the text hero and sign-in are the exceptions.
- A group that belongs together stands on one grey panel (`surface-secondary`, `rounded-surface`): the
  product with its purchase, the filters, an article, a legal text, a form, an order. Boxes do not nest:
  inside a panel, white or pale green tiles separate the parts, not hairlines.
- One emphasised thing per section.
- The phone shows the same structure as the desktop. It shows less at once; it does not shrink.
- Edges that touch the screen use safe-area tokens, never raw `env(safe-area-inset-*)` in a component.

### Depth and shape

Owner decision 2026-12-07.

- **Flat.** Depth comes from three colour planes: page white, then `surface-secondary`, then
  green or black. Resting UI has no shadow and no border. Separation between list rows and sections comes
  from spacing, not hairlines.
- **The four exceptions** (the list is complete):
  1. Floating layers over content (popover, menu, drawer, sheet, toast, the sticky purchase bar)
     use one shadow token, `shadow-overlay`. `shadow-surface` is retired from
     components; a hover lift becomes a colour or scale change.
  2. Form fields (§1.1 rule 4). A field outside a form card may keep a 1px `--field-border` edge. A
     field inside a `.form-card` is a white fill on the card's `surface-secondary` plane, with no
     edge. Its label, its placeholder and the card plane identify it; focus is a 2px accent outline
     and an error a status message bound to the field. Known cost: the white-on-`surface-secondary`
     boundary is below the 3:1 of WCAG 1.4.11, so a field never stands alone without a visible label.
  3. Focus rings are always visible; they are not decoration.
  4. Data tables (order history, tier price tables) may keep row hairlines where columns would
     otherwise misalign. Each kept use carries a `flat-exception` comment.
- Every other border is decorative and goes: dividers, card and panel outlines, the header's bottom
  hairline, avatar rings, outlined chips. Outline buttons, outlined chips and pagination become the
  soft style (`surface-secondary` fill). Status messages keep their tinted fill and drop the border.
  Decorative patterns (checker grids) are removed.
- **Radius, two families chosen by what an element is.** Pressables (buttons, single-line fields,
  the search bar, segmented controls) have the one soft corner of `rounded-soft`; chips and tags take
  `rounded-soft-sm`. `rounded-full` only for truly round things (dots, progress,
  swatches). Containers use `--radius-card` when small or medium (thumbnails,
  cards, product tiles, popovers, menus) and `--radius-surface` when large (panels, sheets,
  drawers, section-sized blocks). A multi-line textarea keeps `--radius-control`.
- **Nesting.** A rounded element inside a rounded container with padding `p` uses
  `max(0.5rem, outer − p)`: the container sets `--outer-radius` and `--outer-padding`, the child uses
  the `radius-nested` utility.
- **Touch.** Every pressable is at least 44×44 CSS px on a coarse pointer (2.25rem on a fine pointer
  for dense desktop UI). Size comes from padding plus `min-height`/`min-width`, never a fixed
  height that clips a long Persian label. Neighbouring targets keep 8px between their hit areas.
  Inline links in running text are exempt.

### Forms and task pages

Learned in the cart and sign-in redesigns (2026-12-07 and 2026-12-08). A task page is one where the
visitor finishes a job: cart, checkout, sign-in, profile forms, contact.

- **One card per form.** Wrap the form in `.form-card` (`globals.css`) on `surface-secondary`, at
  `rounded-surface`. `.form-card` strips every field edge, prefix separator and field
  shadow, fills fields white and gives focus a 2px accent outline. Never nest a second card inside.
- **A door into the shop is one narrow column.** Sign-in and its steps stand in the middle of a white
  page: logo, «ورود به {shop}», one field, one wide button and the way back
  (`apps/web/src/modules/auth/shell.layout.tsx`). No header and no brand panel beside it.
- **The submit is never washed out.** A primary submit stays solid accent while fields are empty
  or invalid; pressing it explains what is missing (a native required check or a `StatusMessage`).
  It is disabled only while a request is pending. A pale disabled button reads as a broken page.
- **Heading inside the card:** the step title as `h1` (`type-section-title`) and one muted line. No
  icon tile, no eyebrow, no breadcrumb on a task page.
- **Messages sit with their field.** Put `StatusRegion` inside the field's block and add spacing only
  when a message exists, so an empty live region adds no gap.
- **Loading mirrors the form.** The Suspense fallback of a form is the form itself without the late
  value, as in `apps/web/src/modules/inquiries/contact.page.server.tsx`, so nothing jumps when it
  arrives.
- **Order summary panel:** a `surface-secondary/60` section at `rounded-surface` with label and value
  rows, savings in accent, the payable amount largest, one accent call to action and the terms
  under it. On a phone a sticky bar (`data-mobile-purchase-bar`, the floating-layer exception)
  repeats the payable amount and the action.
- **Tier hint:** when a quantity break is ahead, one `bg-accent/10` line names it and offers to reach
  it in one press («رساندن به N عدد»). On this store the next tier is the cart's strongest lever.

### Headings

- **No eyebrow.** No small label above a heading, on any page. The heading carries the page; a
  category or date sits under the title as muted meta, if at all.
- **One head, one line.** A page head is the `h1` and at most one line, on white, start-aligned.

### Motion

- Only `transform` and `opacity`. Never `transition: all`. Never ease-in.
- Enter with `cubic-bezier(0.23, 1, 0.32, 1)`. Press scales to 0.97 in about 160 ms.
- Hover effects only for a fine pointer.
- No height jump: either the height is kept or the content slides into place with a transform.
- Every state change (open, hover, press, current) has a transition.
- `prefers-reduced-motion` stops movement and keeps state changes.
- Commerce first: price, product image and the buy action never wait for an animation. No motion
  that delays LCP.

### Robustness

- Every component survives worst-case Persian data: long product names, large Toman prices, missing
  images, zero items, mixed Latin identifiers in `<bdi>`.
- Text and background pairs meet WCAG AA. Focus is always visible. Touch targets are at least 44 px.

## 6. Commerce patterns from Choobinooo

Choobinooo runs the same stack (HeroUI v3, Tailwind 4, Solar). Imitate the patterns below; do
not copy its tokens, its shapes or its motion. Where a pattern here meets a rule in §5, §5 wins.

### Decided by the owner (2026-12-06)

- **Product card shape:** no arch. The card and its image use the named card radius role. The arch
  stays Choobinooo's own signature.
- **Primary action:** the brand green. With the demo of this shop (2026-12-31) black became the second
  filled button. Other secondary actions are soft or ghost (the `outline` variant renders as the soft
  style, §5 "Depth and shape"). On green ground a button is white with accent text, or black.
- **Home hero** (2026-12-31): slides of the staff, on rounded corners inside the container. A shop
  without slides shows words on a green panel with two cutouts. No full-height hero, no curve and no
  arrow any more.
- **Customer reviews:** on the product page only. The home page has no reviews section and no
  review marquee.

### Adopted patterns

- **Product card anatomy**, in this order: photo on a pale green tile with the discount or
  «ناموجود» on it; name in two lines; current price with the Toman mark and the previous price struck
  through; then the button that buys, counts or asks to be told. The heart stands in the quick view and
  on the product page, not on the card.
- **Section head:** title and one line of description on the start side, a single "see all" action
  on the end side. On a phone the action moves under the line.
- **Product page:** gallery on the start side, details on the end side; the
  name with its categories under it; specifications as label and value rows separated by spacing;
  one add-to-cart action; reviews and similar products below.
- **Shop listing:** filters in a side column on a desktop; sort as a row of chips with the active one filled; the result count
  beside the sort. On a phone the filters open in a bottom sheet.
- **Categories:** tiles or cards with a real product photograph and a short label.
- **Real material only:** real product photographs and real reviews from the CMS.

### Not imitated

- Decorative keyframes (`filter-color` hue rotation, 30 s `rotate`), `ease` timing, durations of
  500 to 1000 ms, image zoom to 1.5× on hover.
- Mixed radii without roles (`xl`, `2xl`, `3xl`, `4xl`, `lg`, `full` side by side).
- All nine font weights loaded and headings at 800.
- A section hidden on a phone (`hidden lg:block`) instead of shown in less space.
- Floating badges over content on a phone. The contact button is the one floating button.
- A filled call to action for an empty state (no reviews yet).
