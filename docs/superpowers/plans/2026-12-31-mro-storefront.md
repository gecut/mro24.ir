# «مستر اُ» storefront: implementation plan

**Goal:** turn this copy of the Nexload Commerce Kit into the shop «مستر اُ», a single-vendor Persian online hypermarket: the missing features, the real products, the look of the demo, a reviewed admin panel and a smoke test of every module.

**Architecture:** the layers stay as they are: `packages/schema` → `packages/contracts` → `apps/cms` / `apps/api` → `apps/web`. Cart, checkout, payment, stock, sign-in, search, SMS and the panel work and keep their logic. New behaviour goes into the functionality with its test, then the look calls it.

**How to use this file:** it is the memory of the work. Reread it after a context summary. Work on the branch `feat/mro-storefront`. Finish one phase, with its checks green and its work committed, before the next, and update this file after each phase. The tasks of a phase are written into its section when the phase starts.

## Inputs

| Name | What | Use |
| --- | --- | --- |
| DEMO | The repository of the visual demo, outside this one | Visual source. Read-only |
| Design record | `DEMO/design.md` | Look and patterns. Where it disagrees with `DEMO/src/app/globals.css` or a component, the code wins |
| Business context | `DEMO/docs/master-o-project-context.md` | Pages, flows, scope |
| Data design | `DEMO/docs/database-schema.md` | Category mapping (section 5), import rules (section 9) |
| PRODUCTS | The spreadsheet of the warehouse, 5,894 products, on the machine of the owner | Read-only. Never in Git |
| Template | The Nexload Commerce Kit at commit `9e1932f2` | Read-only |

## Which source wins

1. The task document of the owner, whose decisions this plan copies.
2. This copy, for architecture, routes, data ownership, security, accessibility, speed and commerce rules.
3. DEMO, for everything a visitor sees: layout, colours, type, spacing, component look, copy, section order.
4. `database-schema.md`, for business rules. The mapping below replaces its storage shapes.

## Global constraints

- **The GitHub repository is public.** PRODUCTS holds purchase prices. The file, any extract, the import reports and every key stay out of Git and out of client bundles.
- Secrets come only from the environment. A missing one is named; a value is never printed or committed.
- The page stays white (`#ffffff`) with one light theme.
- Keep routes, server rendering, cache rules, SEO and URL filter state. Filtering, sorting and pages stay on the server.
- A new dependency only when this plan records why the present ones cannot do the job.
- Each stored change gets a reviewed migration.

## Data mapping (decided)

| Topic | Decision |
| --- | --- |
| Flat model | One row is one `product` with exactly one `product-variant`. The UI hides the variant selector when there is one variant |
| Code | «کد» becomes `variant.sku` |
| Money | Integer Toman. PRODUCTS is taken as Rial: divide by 10 and round to the nearest Toman. The owner has yet to confirm Rial |
| Stock | `variant.stockQuantity`; negative becomes 0. The shop launches with the 419 products that have positive stock. All rows are imported and the rest stay drafts |
| Sale | `salePrice`, `saleFrom`, `saleUntil`. The percent stays computed |
| Net content | Goes into `variant.title` when the name states it clearly («۱.۵ لیتر»), else «عددی» |
| Brand | Optional. The import report proposes brands from names; none is created automatically |
| Categories | One flat level, from the mapping table. The listing of a parent includes only its direct children |
| Weighed goods | The 68 rows with unit «کیلو» are drafts. Selling by weight is a later project |
| Order status | The statuses and transitions of the template. DEMO labels are adapted to them |
| Not imported | Purchase and average price, tax, visitor and packaging columns, expiry dates |

## Features (approved, with the schema, contract and panel changes they need, and no others)

| # | Feature | Rules | Phase |
| --- | --- | --- | --- |
| 1 | Barcodes | `product-variants.barcodes`, a list of strings, never in a public answer | 2 |
| 2 | Staff search | Products and variants by name, SKU and barcode, with Arabic «ي/ك» and Persian digits normalised as the order list does | 2 |
| 3 | Source record | `products.source`, staff-only: original name, group, unit, import time | 2 |
| 4 | Import and stock sync | Phase 3 | 3 |
| 5 | Map position | Optional `lat`, `lng` on addresses and in the address snapshot of the order. Staff can open the point in a map. The map is Neshan; reverse geocoding goes through `apps/api` with a server key | 2 |
| 6 | Order note | Optional text for the courier, at most 500 characters: checkout, order, panel, receipt | 2 |
| 7 | Pickup | With a `pickup` method the customer needs a name and phone but no address. The address snapshot becomes optional, and every reader handles its absence: totals, panel, receipt, customer page, SMS | 5 |
| 8 | Delivery area | Optional list of cities on a shipping method, beside its provinces. Empty means no limit. As soon as an active method limits its cities, the customer picks the city from a list. When no method fits an address, the checkout says so and offers to change it | 5 |
| 9 | Order filter | By status in the customer's order list, on the server | 5 |
| 10 | Suggestions | Cart and checkout: published products in stock from the same categories, without those in the cart. Adding one refreshes the quote and never blocks payment | 2 |
| 11 | Home sections | Timed offers with a countdown to `saleUntil`, best sellers from the existing score, a hero slider whose slides (picture, alt text, link, order) staff manage. A section without data is hidden | 2 |
| 12 | Quick shopping | Add to cart and change the count on the product card, quick-view sheet, bottom navigation, floating cart bar | 2 |
| 13 | Address at hand | Choose the delivery address in the header, and add one inside the checkout without leaving it | 2 |
| 14 | Order review | From a delivered order the customer opens the existing product review for each item | 5 |
| 15 | Test code guard | The CMS refuses to start in production with `CMS_TEST_OTP_ENABLED=true`. The local test rig keeps working through an explicit test-only switch | 5 |

Left out of this release, with no dead control in the UI: «محبوب‌ترین» sorting, testimonials about the shop and their form, selling by weight, delivery time slots, a "sell without stock" switch.

## Hard stops

Decide other things yourself and record the reason here. Stop the affected part, continue the rest, and ask the owner before you:

- push, open a pull request, publish an image, deploy, or change DNS or repository settings;
- touch a production or shared database, or a database you did not create;
- send a real SMS or take a real payment;
- change the schema, a public contract or the session design beyond the approved features;
- publish products in production. «دخانیات» stays draft until the owner confirms that selling it online is allowed;
- write legal text, contact details, prices or claims that no input gives you.

## Review focus

Inputs that the features imply and that are easy to forget. Each gets a test in the phase that owns the code.

1. A cart line whose product is unpublished or sold out while it is suggested or already in the cart (feature 10, phase 2).
2. An address saved before the map position existed: no `lat`, no `lng`, and every page of it still works (feature 5, phase 2).
3. An order placed while a stock sync runs (feature 4, phase 3).
4. A name or a barcode typed with Arabic letters, Persian digits or invisible direction marks (feature 2, phase 2).
5. An old order opened after the address snapshot became optional, and a pickup order in every reader (feature 7, phase 5).

## Phases

### Phase 0: baseline

Install, local env files with new secrets, a disposable PostgreSQL, migrate, seed `demo`, run the three apps. Run the checks of `AGENTS.md` section 7, the tests of each workspace and the browser tests. Record the speed with the rig.

**Done when:** every check stands below with its result, and one test purchase with the mock or sandbox gateway has reached a paid order.

### Phase 1: identity

`NEW-SHOP.md` sections 1 to 6, with the texts that still call this repository a template. Name «مستر اُ», brand `#0c7e52`, event `#efb13b`, order prefix `MRO`. The logo as a one-colour `brand/mark.svg`; the PNG of DEMO unchanged where a full-colour logo fits. The font Peyda, only the weights in use.

**Done when:** `brand:check` and `assets:check` pass, and a search for «فروشگاه نمونه» finds only tests, examples and documentation.

### Phase 2: features 1, 2, 3, 5, 6, 10, 11, 12, 13

Without the final look. Order: schema, contracts, CMS and API, panel, then the `.feature` files with their tests. New fields stand in the admin views as `ADMIN-PANEL.md` describes.

Tasks, all done:

- [x] Schema and contracts: `barcodes`, `source`, position, note, home sections `offers` and `bestSellers`, slides, `soleVariant` on the product card, `catalog.suggestions`, `customers.locateAddress`.
- [x] CMS: fields, migration `20261231_154206_mro_storefront_features`, staff search by name, code and barcode, suggestions, offers, best sellers, note and point in the snapshot of the order.
- [x] API: suggestions, the address of a point through Neshan with `NESHAN_API_KEY`, the note at the order.
- [x] Panel: slides in the home page editor, barcodes and source on the product, note and map link on the order and on both papers.
- [x] Storefront: a feature with its test for each of 5, 6, 10, 11, 12 and 13, listed in `STOREFRONT-FEATURES.md`. Offers, best sellers and slides have a plain look. The other features get theirs in phase 4.

**Done when:** each feature has a passing test at the layer that owns its rule; the migrations run on an empty database and on the baseline one; `migrate:create schema-check --skip-empty` then creates no file; a test proves that public answers hold neither `source` nor `barcodes`.

### Phase 3: product import and stock sync (feature 4)

From a reset disposable database with the seed level `essential`. One repeatable CMS command that takes the path of the spreadsheet, with a dry run that writes nothing and prints the report.

Import:

- The key is `sku`: a second run creates no duplicate. It may update price, barcodes and `source`. It leaves title, category, brand, pictures, sale and status alone.
- Normalise the title with `@nexload-sdk/persian`, keep the original in `source`. The 6 repeated names get distinct slugs.
- Barcode rule of `database-schema.md`: one bad fragment skips the barcodes of that row and reports the row.
- A price under 1,000 Rial is reported. The row stays a draft, and a later run never overwrites a good price with it.
- Everything starts as `draft`. An extra flag, refused in production, publishes rows with stock, a category and a valid price.
- Batches, not one cache request per row, and the search index rebuilt once at the end.

Stock sync:

- Stock is written on creation. A later run changes it only with an explicit flag and the time the file was exported.
- New stock = the count in the file minus the units of orders that hold stock and had not been shipped at the export time, never below 0. This assumes that staff enter an online order in the warehouse software when they ship it.
- Write through the stock service, under the same locks as an order.
- A product missing from the file is only reported.

Expected: 5,894 rows, 21 source groups, 419 with positive stock, 844 negative, 4,631 zero, 18 with a price under 1,000 Rial, 68 weighed, 201 in «دخانیات».

**Done when:** the dry run matches these counts or explains each difference, a second real run creates nothing, and tests cover price, stock, barcode, repeated name, rerun, and a sync with a pending, a paid, a shipped and a cancelled order.

Tasks, all done:

- [x] Reader without a new dependency, plan, report and options in `apps/cms/scripts/warehouse`, with unit tests.
- [x] `applyStockCounts` in the stock service, with tests for each state of an order and for an order that is placed meanwhile.
- [x] One search rebuild and one storefront message for a run: `SKIP_SEARCH_SYNC` and `importTags`.
- [x] The command in the image of the CMS, and [WAREHOUSE.md](../../operations/WAREHOUSE.md).
- [x] The real file imported twice into an empty shop.

### Phase 4: storefront look

First a table here with every DEMO page, section, sheet and state: its counterpart, and restyle, add or drop. Then, each on phone and desktop: tokens and shared parts, header, footer and bottom navigation, product card, catalogue, product page and sheet, search, cart, checkout with address map, sign-in, account, home, articles, contact. The same style for the pages that DEMO lacks: payment result, order detail and receipt, returns, notifications, legal pages, password reset, errors.

Surfaces of DEMO and their counterpart here. "Closed" says that the row was compared at 390, 768 and 1440 px.

| DEMO | Here | Work | Closed |
| --- | --- | --- | --- |
| `globals.css`: neutral greys, flat fills, 0.75rem corners, filled fields | `styles/globals.css` | Restyle the tokens; every page follows | yes |
| Header desktop: logo, links, wide search, address, account, cart | `site-chrome/_header-bar`, `header` | Restyle; add the address | yes |
| Header phone: logo row, then a sticky row with menu and search | the same | Restyle | yes |
| Menu sheet of the phone | `_mobile-navigation-*` | Restyle; our categories stay | yes |
| `FloatingBottomNav` with the cart row | new `_bottom-navigation` | Add. Home, products, cart and account instead of articles and contact, because the phone header has no cart and no account button | yes |
| `FloatingCartBar` desktop | new `site-chrome/_cart-bar` | Add | yes |
| Footer, black, four columns | `footer` | Restyle; real channels, legal links and trust badges only | yes |
| `HeroShowcaseCarousel` | `landing/_hero-slider` | Restyle; the text hero stays for a shop without slides, on a rounded panel | |
| `CategoryShowcase` grid and strip | `landing/_categories`, `catalog` | Restyle; add the strip to the shop page | |
| `FlashOffersSection` | `landing/_offers` | Restyle | |
| `HomeProductsSection` with category tabs | `landing/_products` | Restyle | |
| `AboutMrOSection`: «ارسالمونم رایگانه» | `landing/_about` | Drop the claim, which nobody confirmed; keep our text | |
| `BestSellersSection` | `landing/_best-sellers` | Restyle | |
| `HomeArticlesSection`, `ArticleCard` | `landing/_articles`, `articles/card` | Restyle | |
| Testimonials and their form | none | Drop, as decided | |
| `FaqSection` | `landing/_faq` | Restyle | |
| `ProductCard`: add button, counter, bell | `catalog/product-card` | Restyle; add quick shopping | yes |
| `ProductDetailsSheet` | new `catalog/quick-view` | Add | yes |
| Catalogue: panel of filters, row of orders, pages | `catalog/listing` and its parts | Restyle; no «محبوب‌ترین» | yes |
| Product page: one panel, reviews, similar goods | `catalog/product.page` | Restyle | yes |
| `LiveSearchBar` | `search` | Restyle | |
| Cart | `carts/cart.page` | Restyle; add suggestions | yes |
| Checkout: address with map, sending, payment, note | `checkout/panel` | Restyle; add note, new address, suggestions. One page instead of two steps; one colour for every choice | yes |
| `AddressMapPicker`, `NeshanMapView` | new `account/_address-map` | Add. The key comes from `NESHAN_WEB_KEY`; no OpenStreetMap in its place | yes |
| `AuthFlow`, `AuthModal` | `auth` | Restyle | |
| Dashboard: summary, orders, addresses, wishlist, profile | `account`, `orders` | Restyle | |
| Articles list and article | `articles` | Restyle | |
| Contact | `inquiries/contact.page` | Restyle; no invented discount panel | |
| Skeletons, breadcrumb, toast, empty states | `shared/ui` and the skeletons | Restyle | |
| none | Payment result, order detail, receipt, returns, notifications, legal pages, password reset, errors | Same style through the tokens and parts | |

- `STOREFRONT-FEATURES.md` is the contract: the look calls the features, keeps every one reachable and connects everything in «What a new look must connect».
- The DEMO `StoreProvider`, mock API, `localStorage` cart, demo sign-in, in-browser filtering and simulated delays stay behind.
- Solar icons and the motion approach of this copy.
- The address fields that delivery needs stay. The map loads only when it is opened, reads its key from the environment, extends the content security policy only for its hosts, and the form can be finished when the map fails.
- Every surface works with a missing photo, a missing brand, a long name, zero stock and an empty list.
- Reviews, ratings, sales numbers, contact details and addresses of DEMO are placeholders: show CMS data or hide the section.
- Update `docs/design/`, and the colour rules in `AGENTS.md` where they differ.

**Done when:** every row of the table is closed, screenshots at 390, 768 and 1440 px beside DEMO show no unexplained difference, the unit and browser tests pass, and the rig shows no regression against phase 0 that this plan does not explain.

#### State of phase 4 at the move

An empty "Closed" cell in the table is open work. In detail:

| Rows | State | What is left |
| --- | --- | --- |
| Home: slider, categories, offers, products, about, best sellers, articles, FAQ | Half done: coded, unit tests pass, seen once at 390 and 1440 px | Compare closely, look at 768 px, a shop without slides, sections without data. `CategoryShowcase` as a strip on the shop page |
| `LiveSearchBar` | Open | Rows and sheet of `search`. The old side space of 1.5rem stands in `_category-tiles.comp.tsx` and `_sheet-field.comp.client.tsx` |
| `AuthFlow`, `AuthModal` | Open | Logo in the middle, «ورود به مستر اُ», one grey field with a green ring, a wide main button |
| Dashboard | Open | Overview, orders, addresses, wishlist, profile |
| Articles list and article | The card is done, the pages are open | Filter panel in grey with chips and search; two columns on the phone, three on the desktop; the article on a grey panel; skeletons like the new card |
| Contact | Open | A panel with the channels beside a panel with the form |
| Skeletons, breadcrumb, toast, empty states | Open | |
| Pages that DEMO lacks | Open | Payment result, order detail, receipt, returns, notifications, legal pages, password reset, errors |

Not run since the look changed: the browser tests, the rig, photos at 768 px of the open rows and photos of the account. In a clean clone without the Peyda files the checks of phase 0, `pnpm build:ci` and 3,681 unit tests passed, all but `check-doctrine-names`: it named the two font modules. They moved, and that check, the types, the lint of the changed files and the build of `apps/web` passed afterwards. The tests: api 247, cms 1,652, web 1,419, contracts 83, observability 17, schema 263. `migrate:create schema-check --skip-empty` creates no file.

Differences from DEMO that are decided:

- The phone shell holds below `lg`. The bottom navigation has home, products, cart and account.
- One checkout page instead of two steps, and green is the only colour of a choice there.
- No breadcrumb on the cart. No OpenStreetMap in place of a Neshan map that fails.
- The category chips of the home page are links, not tabs: the home page has no products for each category.
- Every question of the FAQ has the same icon. Texts of 11 px in DEMO have 12 px here.
- Article cards show no reading time, because the list has no data for it.
- Claims, testimonials, the review form of the shop, invented numbers and contact details of DEMO are left out.
- The archive runs with Vazirmatn. Without the Peyda files the shop does too, so the two still compare; a line may break elsewhere than in the approved demo.

Left-overs to clean before phase 4 closes:

- `embla-carousel-autoplay` in `apps/web/package.json` has no user any more. `data-on-hero` and `group-data-[on-hero=true]` in `site-chrome` have none either.
- `apps/cms/scripts/seed/site-globals.ts` still holds sentences of the template that are claims about a shop.
- The browser tests in `apps/web/e2e` expect the old look: a press on a card now opens a sheet, the phone header has no cart button, there are two `input[name="q"]`, the menu has other selectors, adding on a product page opens no cart dialog, and `data-mobile-purchase-bar` is gone.
- `next dev` warns at `category-route.page.server.tsx` for `/shop/c/[slug]`. A production build reports React error 418, server and browser HTML that differ, on `/checkout` and `/profile` for a signed-in customer. This is a defect to repair before phase 4 closes: `member.mjs`, then `shot.cjs` with `STATE`, shows it.
- Documents to bring up to date: `DESIGN-SYSTEM.md`, `DESIGN-SKILLS.md`, the colour rules in `AGENTS.md`, `NEW-SHOP.md`, `STOREFRONT-FEATURES.md`.

### Continue in the cloud

The owner moved the work to the cloud on 2026-12-31, before the end of phase 4. The rest of phase 4 and phases 5 to 10 run there. When the owner says "continue": read this plan, rebuild the environment, run the checks once and compare them with the log below, finish phase 4 against `docs/demo-archive`, then go on through phase 10.

Commits and pushes go to `feat/mro-storefront` only (the cloud session of 2026-12-31 has its own branch, `feat/mro-storefront-n773de`). Every other hard stop holds: no pull request, no push to `main`, no image, no deploy, no real SMS or payment.

#### Rebuild the environment

A clean Linux machine needs Node 24.24.0, pnpm 10.26.0 (`corepack enable`), Bun 1.4.5, PostgreSQL 17 with `psql`, Python 3 and OpenSSL: the versions of `.github/workflows`. The database server refuses to run as root. With the packages of Debian or Ubuntu: `service postgresql start`, then `su postgres -c "psql -c \"alter user postgres password 'postgres'\""`. `STACK_PG` names another local server. The scripts ran only on macOS so far.

```bash
pnpm install --frozen-lockfile
pnpm --filter web exec playwright install --with-deps chromium
pnpm build:deps
bash scripts/stack/checks.sh build
bash scripts/stack/env.sh mro_look
bash scripts/stack/shop.sh mro_look
bash scripts/stack/stack.sh up cmsdev api webdev media
```

[scripts/stack/README.md](../../../scripts/stack/README.md) has the rest: pictures, a signed-in customer, the rig, a purchase. On Linux the rig measures load, memory and deploy too. "Before" is measured on the same day from a worktree of `6885094`, the commit of `main` where this branch starts; the tag `mro-baseline` is not pushed.

Good to know:

- These steps were run once in a clean clone on the Mac, without the Peyda files, with production builds in place of `cmsdev` and `webdev`: the shop, a signed-in customer with an order, and the archived demo all worked.
- The seed `demo` holds goods of a general shop, such as shirts and lamps, not groceries, and no slides. Compare shapes with DEMO, not pictures.
- The seed `demo` writes the service account that `apps/api` needs. A shop that was seeded with `essential` has none, and the cart answers with an error until a row in `service-accounts` holds the key with the scopes `catalog:read`, `content:read`, `commerce:write` and `payments:verify`.
- `payments.createAttempt` pays only with a method of the type `zibal`. `buy.mjs` makes one in sandbox mode.
- `next build` of the CMS ends with 0 even when the panel config fails: read its output.
- A one-time script for the CMS imports `./src/payload.config` and runs with `bash scripts/stack/cms-env.sh <database> pnpm payload run <file>`. Delete it afterwards.

The network has to reach the npm registry, GitHub, `fonts.googleapis.com` and `fonts.gstatic.com` (the builds load Vazirmatn), the browser download of Playwright, and for a real map or a real test purchase the hosts of Neshan and `gateway.zibal.ir`.

#### Compare with DEMO

[docs/demo-archive](../../demo-archive/README.md) says how to build it. Then:

```bash
bash scripts/stack/stack.sh up demo
FULL=1 node scripts/stack/shot.cjs .stack/demo http://127.0.0.1:4173 390,768,1440 home=/ auth=/auth/ contact=/contact/
node scripts/stack/pair.cjs .stack/pair.png 2000 .stack/now/home-390.png .stack/demo/home-390.png
```

`STEPS=$PWD/scripts/stack/steps/demo.cjs` fills its cart and opens its sheets. The folder leaves the repository when phase 4 is closed.

The business context and the data design of DEMO are not in the archive. What phases 5 to 10 need from them stands in this plan: the data mapping, the features and the review focus.

#### Environment variables

`env.sh` makes local values for all but the last three groups. No value belongs in Git.

| Where | Names |
| --- | --- |
| CMS | `NODE_ENV`, `PORT`, `SITE_URL`, `WEB_URL`, `CDN_URL`, `DATABASE_URL`, `TEST_DATABASE_URL`, `PAYLOAD_SECRET`, `CUSTOMER_ASSERTION_SECRET`, `WEB_REVALIDATION_SECRET`, `PAYMENT_SERVICE_TOKEN`, `SMS_SERVICE_TOKEN`, `NEXLOAD_SEAL_PUBLIC_KEY`, `CMS_HEALTHCHECK_TOKEN`, `CMS_SEED_ADMIN_PASSWORD`, `CMS_SEED_SERVICE_API_KEY`, `CMS_TEST_OTP_ENABLED` |
| API | `NODE_ENV`, `PORT`, `HOSTNAME`, `CMS_URL`, `CMS_SERVICE_AUTHORIZATION`, `CUSTOMER_ASSERTION_SECRET`, `API_SESSION_SECRET`, `API_ALLOWED_ORIGINS`, `API_TRUSTED_PROXY_HEADER`, `API_HEALTHCHECK_TOKEN`, `SESSION_COOKIE_DOMAIN`, `PUBLIC_WEB_URL`, `PAYMENT_CALLBACK_URL`, `PAYMENT_RESULT_URL`, `PAYMENT_SERVICE_TOKEN`, `SMS_SERVICE_TOKEN`, `NEXLOAD_SEAL_PRIVATE_KEY` |
| Web | `PORT`, `SITE_URL`, `CMS_URL`, `API_INTERNAL_URL`, `NEXT_PUBLIC_API_URL`, `WEB_REVALIDATION_SECRET`, `WEB_WARM_UP`, `WEB_HEALTHCHECK_TOKEN` |
| Neshan, from the owner | `NESHAN_WEB_KEY` (web, the map), `NESHAN_API_KEY` (API, the address of a point) |
| Search, optional | `MEILISEARCH_URL`, `MEILISEARCH_API_KEY` |
| Analytics, optional | `NEXT_PUBLIC_UMAMI_URL`, `NEXT_PUBLIC_UMAMI_WEBSITE_ID` |

#### What needs the Mac of the owner, PRODUCTS or an account

- **PRODUCTS** never goes to the cloud. The import and the stock sync were run with it in phase 3 and have tests with made-up rows. Phases 6 and 7 use the seed `demo`. Whatever needs the real 5,894 products is a step for the owner in the launch list: the import in production, the photos, the review of the brands and of the 11 rows with a bad barcode.
- **Peyda**: the owner has the four files. [The README beside them](../../../apps/web/src/styles/fonts/README.md) says where they go before a production build. A last look at the shop with Peyda needs them.
- **Neshan**: the map and the address of a point were seen only without a valid key. Both keys come from the owner.
- **Zibal**: a sandbox purchase needs only the network. A real merchant code comes from the owner.
- Local databases of the Mac, with the imported shop, stay there.

### Phase 5: features 7, 8, 9, 14, 15

Order of layers and done criterion of phase 2, look in the style of phase 4.

**Done when:** a pickup order and a delivery order each go from the cart to their last status, and the browser tests pass.

### Phase 6: admin panel

Review as an admin and as an employee: each list and form opens, saves, shows Persian text and validation, and respects the role. Look closely at finding a product by name, code and barcode, price and stock, adding a photo, publishing, slides and home sections, the cities of a shipping method, and a delivery and a pickup order through their statuses.

**Done when:** a table here has screen, role, result and fix. Defects of this work and defects that block selling are fixed; the rest is listed.

### Phase 7: module smoke test

One quick pass per module in the browser, on imported data or a separate `demo` database.

| Module | Pass |
| --- | --- |
| Sign-in | OTP in test mode, wrong code, password, return to the interrupted step |
| Cart | Guest cart merged at sign-in, stock limit, changed price, suggestion added |
| Checkout | New address with and without the map, city outside the area, pickup, note, discount code |
| Payment | Success, cancel and failure, with the test gateway |
| Orders | Customer view and filter, staff transitions, cancel returns the stock |
| Others | Search, wishlist, stock alert, review, return request, contact form, SMS queue |
| Platform | A CMS edit reaches the storefront, health endpoints answer |

**Done when:** each row has evidence or a named blocker. Failures are fixed with a regression test.

### Phase 8: remote license kill-switch (apps/web)

The vendor keeps remote control of a storefront after it runs on the customer's own server. A central vendor server returns one signed verdict number: `-1` shows a full-screen suspended page in place of the site, `0` is normal, `> 0` adds that many milliseconds of artificial server-render latency. The verdict is refreshed on every cache purge and on a periodic poll, and never on the per-visitor render path.

Scope and threat model: the customer has root and the source, so a determined operator can patch the check out — that is out of scope and not worth more effort. The signature and the freshness window defeat only the cheap attacks: a fake local server that answers `0`, or a replay of a captured healthy answer. This is commercial leverage, not DRM.

One self-contained module `apps/web/src/modules/license/`, server-only. No new runtime dependency: WebCrypto for the ed25519 check, `zod` for the payload. Feature and look split: the enforcement logic (`.util`, `.service.server`, `.job.server`) is apart from the suspended-page look (`.page` + token CSS). New behaviour gets its test first.

- `verdict.schema.ts` (zod): `{ shopId: string, value: int ≥ -1, issuedAt: ISO, expiresAt: ISO, nonce: string }`.
- `verify-verdict.util.ts` (+test): ed25519 over the exact payload text with the embedded public key, then freshness (`expiresAt` not past) and `shopId` match. Pure; rejects on any failure. Fixtures sign with a generated key pair.
- `license-state.util.ts` (+test): the pure grace/fail machine. From the last verified value, the time of the last valid verdict, the boot time and `now`, it resolves `normal | delay(ms) | suspend`. Within `LICENSE_GRACE_MS` it keeps the last state; past it, it escalates to a degrade latency; past `LICENSE_HARD_GRACE_MS` it suspends. With `enforce` off it is always `normal`. With no verdict ever, the clock runs from boot.
- `apply-latency.util.ts` (+test): the delay in ms to apply for a state.
- `license-state.service.server.ts`: the in-memory singleton (last value, times, resolved state) and the only clock. The getter returns the stored resolved state and calls no dynamic API (`Date.now`, `crypto.randomUUID`), so a cached render stays static; time is read only off the render path, in record and poll.
- `license-client.service.server.ts`: POST `{ shopId, nonce }` to `LICENSE_CENTRAL_URL`, short timeout, logged. External input, verified before trust.
- `refresh-verdict.service.server.ts`: fetch → verify → record, always advance the state to now; if the applied state changed, revalidate `CACHE_TAGS.storefront` so cached pages re-render. Best-effort, never throws into callers.
- `license-poll.job.server.ts`: a loop on `LICENSE_POLL_INTERVAL_MS`, started from `instrumentation.ts register()` beside `startWarmUp()`, nodejs-only, fire-and-forget, never delays boot or the health check.
- `suspended.page.tsx` + `_suspended-notice.comp.tsx`: a full-screen server-rendered notice, design tokens only, white ground, RTL, Persian.

Three seams: `instrumentation.ts` starts the poller; `revalidate.endpoint.server.ts` also kicks `void refreshVerdict()` on every purge; `root.layout.server.tsx` reads the state once and, with `match().exhaustive()`, renders the suspended page instead of the children for `suspend`, awaits the delay then the children for `delay`, or the children for `normal`. No network call in render. Health lives in route handlers under `app/api`, which no layout wraps, so suspend and delay never touch it.

Env, added to the web t3 server schema (`env.constants.server.ts`), exposed as `licenseEnv`: `LICENSE_ENFORCE` (`off|on`, default `off`, so dev, test and CI are untouched), `LICENSE_CENTRAL_URL`, `LICENSE_SHOP_ID`, `LICENSE_PUBLIC_KEY` (base64 ed25519, not a secret), `LICENSE_POLL_INTERVAL_MS` (default 300000), `LICENSE_GRACE_MS` (default 21600000, 6h), `LICENSE_HARD_GRACE_MS` (default 259200000, 72h). The degrade latency is a named module constant. With `enforce` off the whole layer is a no-op: no poller, no fetch, no delay, never suspended. `docs/operations/NEW-SHOP.md` gets a line for these.

Out of scope: enforcement in `apps/api`, per-request edge middleware, and any per-request network — the design already makes the per-visitor cost zero.

**Done when:** the pure logic is unit-tested (verify, state machine, latency), the three seams are wired, `apps/web` `bun test`, `check-types`, `lint`, `check-workspace-boundaries`, `check-cycles`, `check-nexload-adoption`, `check-doctrine-names`, `check-design-tokens` and `build:ci` pass, and the storefront no-slowdown check shows the render path unchanged when `enforce` is off.

### Phase 9: courier delivery zones with a Neshan map (owner request, 2026-12-31)

The owner wants the courier (`پیک`) fee set by geography, drawn on a Neshan map in the panel, in place of its flat price. Decided with the owner: concentric rings around the shop, and a flat fee for each ring.

- **Data.** The courier shipping method gains a group (condition: `provider === "courier"`): the shop point (`originLat`, `originLng`) and an ordered list of rings, each a radius in km and a flat fee. The fields are editable by hand, so the panel works when the map does not; the map is a convenience over them.
- **Pure logic** (`packages/schema`, test first): a haversine `distance.util`, and courier zones folded into `shipping-policy.service.ts`. The context carries the address point. A courier method with rings is offered only when the point falls in a ring; its cost is that ring's fee (the smallest ring whose radius covers the distance). Without rings the method keeps its city and flat-price behaviour. The free-above rule still applies to the ring fee.
- **Seams.** `_resolve.service.ts` passes the address point into the shipping context; the checkout contract carries it; the storefront shows the computed courier fee for the chosen address. City-based availability is unchanged for post and tipax.
- **Panel.** The courier method's form has a «محدوده‌های پیک روی نقشه» section with the shop point (`originLat`, `originLng`) and the rings (radius + fee), hand-editable and fully working. The visual Neshan drawing widget over these fields is deferred: its SDK and tiles come from hosts the cloud proxy refuses and need a key, so it cannot be built or verified here. The owner adds it, or draws on it, on a deployment with a key; the hand-editable fields are the always-working path (the earlier Neshan decisions: the map is a help, never a condition).
- **Shipping reduced to one shop.** The owner asked to keep only in-city courier and shop pickup: the provider field offers only those two and the seed holds only courier, while the full provider tuple stays for older order snapshots and the lifecycle rules.
- **Owner decisions taken:** rings are concentric around one shop point; each ring has one flat fee. Chosen while building: the smallest covering ring wins; an address beyond the rings or without a point is not offered the courier, and the checkout asks for the missing point; the free-shipping sum also covers a ring fee.
- **After the review:** an active courier must name its area (rings, or cities and provinces with one price), and rings need `NESHAN_WEB_KEY`. The city and province fields are shown again while there are no rings. The seed leaves the courier off.

Blocked here: `api.neshan.org` and the Neshan map CDN are refused by the cloud proxy and no key is set, so the map's own rendering, drawing and geocoding are not run in this environment. The data model, the fee and availability logic, and the checkout integration are built and unit-tested; the owner verifies the live map on a deployment with a key.

**Done when:** the pure logic is unit-tested (distance, ring selection, fee, availability), the checkout computes the courier fee from the address point, the schema migration is created, `check-types`, `lint`, `check-workspace-boundaries`, `check-cycles`, `check-payload-schema-coverage`, `check-nexload-adoption`, `check-doctrine-names`, `check-design-tokens`, `bun test` of the touched packages and `build:ci` pass, and the storefront no-slowdown check holds.

### Phase 10: handover

- Every check of phase 0 again, and `pnpm build:ci`, the license module (phase 8) among them: its unit tests, the adoption, cycle, boundary, doctrine-name and design-token checks, and the no-slowdown proof with `LICENSE_ENFORCE` off.
- A backup and restore procedure for PostgreSQL and the media volumes, the restore proved once on a disposable database.
- `docs/operations/LAUNCH-CHECKLIST.md`: environment variables, first admin account, import and sync commands, shipping, SMS, payment, map keys, legal texts, domain, backup, rollback, and who does each. The rate limits live in memory, so the API runs as one instance.
- A list of the changes that would help every shop. The copy shares no Git history with the template, so changes move by cherry-pick or patch.

**Done when:** the final report states what works, what was not tested and why, remaining defects by severity, and the open owner decisions: Rial, delivery cities and prices, the moment an order enters the warehouse software, «دخانیات».

## Decisions made on the way

| Date | Decision | Reason |
| --- | --- | --- |
| 2026-12-31 | `.enola/hooks.json` stays uncommitted | A hook of the machine writes it at every session start |
| 2026-12-31 | Test purchases use the sandbox of Zibal, not the mock gateway | The API pays only with a `zibal` method, and changing that is no approved feature |
| 2026-12-31 | The speed comparison of phase 4 measures "before" again, from a worktree of the baseline commit | `STOREFRONT-PERFORMANCE.md` allows only numbers of the same day and machine |
| 2026-12-31 | The icon stands on the brand green, not on the gold | White on gold has a contrast of 1.91, white on the green 5.09 |
| 2026-12-31 | The rail of the panel is the dark green `#174d38` of DEMO, and the panel keeps its font | The font of the panel belongs to no visitor, and Peyda has no figures made for tables |
| 2026-12-31 | Peyda in the weights 400, 700, 800 and 900 | These are the weights of the type steps |
| 2026-12-31 | The Peyda files stand outside the repository; without them the shop builds with Vazirmatn | The repository is public and the licence of Peyda does not allow that. Vazirmatn is free (OFL) and the panel uses it already |
| 2026-12-31 | A cleaned copy of DEMO stands in `docs/demo-archive` until phase 4 is closed | The cloud cannot reach the private repository; the owner agreed to publish the copy |
| 2026-12-31 | `ROADMAP.md` starts empty | Its entries were the plans of the template |
| 2026-12-31 | The description of the shop does not name fruit | No group of the warehouse holds any |
| 2026-12-31 | The pictures of the hero and of the about section are small images of DEMO, enlarged | No input has larger ones. The owner can replace them, and slides come from the panel |
| 2026-12-31 | «مشاهده روی نقشه» in the panel opens Google Maps | Its link format is documented; Neshan documents none. The customer still sees Neshan |
| 2026-12-31 | The address of a point is a help and never a condition: no key, a slow map or an unknown point answer "nothing", and the customer writes the address | Delivery needs the written address, not the point |
| 2026-12-31 | A point fills only an empty field or one that an earlier point filled | It must not write over the words of the customer |
| 2026-12-31 | Adding from a product card or a suggestion does not open the cart | Quick shopping means many products in a row; the cart bar shows the result |
| 2026-12-31 | The address in the header is the default address of the account | The checkout already starts with the default address, so nothing new is stored |
| 2026-12-31 | When the cart changes on the checkout page the amounts are read again; if that fails, paying stays possible and the CMS refuses a wrong amount | Rule of feature 10 |
| 2026-12-31 | The stored home page is cleared by prices, stock and sales too | Offers and best sellers follow them |
| 2026-12-31 | The banner is hidden by default, the timed offers and the best sellers are shown | Order of DEMO |
| 2026-12-31 | The price of a product that the import made without one is 0 and its model is off | A model needs a price in the database, and publishing needs an active model |
| 2026-12-31 | A new price that is not above the sale is reported, not written | The CMS refuses such a pair, and only staff can say which of the two is wrong |
| 2026-12-31 | The model is named after the net content only when the name states exactly one, else «عددی» | A guess on 3,500 products would be wrong text in the shop |
| 2026-12-31 | Brands are proposed in the report, not created | The first word of a name is often a kind of goods |
| 2026-12-31 | The import does not touch products without `source` in the list of missing ones | Staff made them; the warehouse never knew them |
| 2026-12-31 | The content security policy gets no host of the map | The policy of this copy names no `connect-src`, `img-src` or `worker-src`, so it blocks nothing of the map. Only `geolocation` opens, for the shop itself |
| 2026-12-31 | The web key of Neshan goes from the server to the address form as a prop | A `NEXT_PUBLIC_` value is fixed in the image at build time; the owner sets this one at run time |

| 2026-12-31 | Nobody chooses a pickup for the customer: it is only selected by a press | A preselected pickup would turn a delivery into a visit to the shop |
| 2026-12-31 | A closed list of cities appears only while every active method that delivers names its cities; otherwise it has «شهر دیگر» | A method without cities still delivers everywhere |
| 2026-12-31 | A pickup that is ready uses the status `shipped` with other words, and its own message `order-ready` | A new status would change every reader and every stored order |
| 2026-12-31 | The pickup method is in the seed `demo` only | Whether the real shop has a counter is for the owner to say |
| 2026-12-31 | A production CMS takes the fixed login code only together with `CMS_TEST_ENVIRONMENT=true` | Feature 15: one wrong variable must not open every account |
| 2026-12-31 | The cloud pays through a local stand-in for Zibal (`scripts/stack/zibal.mjs`) | The network of the cloud blocks `gateway.zibal.ir` |
| 2026-12-31 | The license state is resolved off the render path (poll and purge), and the layout reads a stored value with no `Date.now` | A dynamic API in the render path would opt every page out of the static prerender, against the storefront speed doctrine |
| 2026-12-31 | The license degrade latency is a module constant, not an env var | The deployment already chooses whether the layer runs; one tuned escalation value keeps the env list and the shape fixed |
| 2026-12-31 | The signed verdict is verified over the exact payload text the central server sends | A re-serialization before the check could differ from the signed bytes and reject a valid verdict |

## Log

### Phase 0

Machine: macOS, 8 GB, Node 25.9 (the engines name 22, 24 and 26; CI uses 24.24.0), Bun 1.4.4 (CI 1.4.5), PostgreSQL 17.2.

Source: the unchanged template copy (commit `6885094`, local tag `mro-baseline`).

| Check | Result |
| --- | --- |
| `env:check`, `env:audit`, `check-types`, `lint`, `check-workspace-boundaries`, `check-cycles`, `check-payload-schema-coverage`, `check-nexload-adoption`, `check-doctrine-names`, `check-design-tokens`, `brand:check`, `assets:check` | exit 0 each |
| Unit and integration tests | 0 failures: api 232, cms 1,601 (3 skipped), web 1,402, contracts 80, observability 17, schema 251 |
| `pnpm build:ci` | exit 0, 65 s |
| Browser tests on the rig, testing build | 53 passed |
| Speed on the rig, build `before` | Pages, priorities and navigation measured. Load, memory and deploy **not measured**: `measure.mjs` reads the memory from `/proc`, which macOS does not have, and stops there |
| Test purchase | Order `NX-00001033`, 1,498,000 Toman, went from `placed` to `paid` through the sandbox of Zibal (merchant `zibal`, no money moves). The gateway showed 14,980,000 Rial, so the change of unit is right |

Speed of the phone, middle value of the runs. Phase 4 measures "before" again on its own day.

| Page | First paint, ms | Largest paint, ms | Interaction, ms | Layout shift | HTML, KB | Scripts, KB |
| --- | --- | --- | --- | --- | --- | --- |
| Home | 2,244 | 2,744 | 144 | 0 | 31 | 489 |
| Listing | 2,468 | 2,816 | 120 | 0 | 29 | 544 |
| Category | 2,464 | 2,856 | 120 | 0 | 26 | 544 |
| Product | 2,476 | 2,812 | 120 | 0 | 26 | 552 |
| Article | 2,020 | 2,368 | 128 | 0 | 20 | 451 |
| Cart | 2,256 | 2,324 | 120 | 0 | 16 | 509 |

What the purchase taught: `payments.createAttempt` takes only a method of the type `zibal`, and a test pins that. The mock gateway can be stored, but the storefront never pays with it, so a local purchase needs the sandbox and the network.

### Phase 1

Every check of phase 0 again: exit 0. Tests: 3,583 pass, 0 fail. `pnpm build:ci`: exit 0. «فروشگاه نمونه» stands only in two tests, in `NEW-SHOP.md` and in this plan.

The Peyda files stood in this phase's commit until the owner had them taken out of the history before the first push.

### Phase 2

| Check | Result |
| --- | --- |
| Checks of phase 0 | exit 0 each |
| Unit and integration tests | 3,675 pass, 0 fail: api 247, cms 1,628, web 1,437, contracts 83, observability 17, schema 263 |
| `pnpm build:ci` | exit 0 |
| Migrations | Run on an empty database and on a baseline one with demo data; `pg_dump --schema-only` of both is the same |
| `migrate:create schema-check --skip-empty` | creates no file |
| Public answers without `source` and `barcodes` | `catalog/product.collection.integration.test.ts` |

Not tested: a real answer of Neshan. It needs a server key in `NESHAN_API_KEY`; without one the address of a point stays empty and the form works.

### Phase 3

Run on an empty shop with the seed level `essential`.

| Fact | Expected | Found |
| --- | --- | --- |
| Rows, groups | 5,894 and 21 | the same |
| Stock positive, negative, zero | 419, 844, 4,631 | the same |
| Price under 1,000 Rial | 18 | the same |
| Weighed, «دخانیات» | 68, 201 | the same |
| Repeated names | 6 | the same |
| Rows with a bad barcode | not stated | 11, reported |

- First real run: 5,894 products, 5,894 distinct links, 9 categories, 5,550 with a category, 418 published on the local shop, 25 s.
- Second real run: nothing created, updated or published, the same rows, 2 s.
- «دخانیات»: all drafts.
- Tests: 20 of the command, 4 of the stock count.
- Checks of phase 0: exit 0 each. Tests: 3,699 pass, 0 fail (api 247, cms 1,652, web 1,437, contracts 83, observability 17, schema 263). `pnpm build:ci`: exit 0.

### Phase 8

The remote license kill-switch of `apps/web`, in one module `src/modules/license/`.

| Check | Result |
| --- | --- |
| License unit tests (`bun test src/modules/license`) | 19 pass, 0 fail: verify (signature, schema, shop, freshness, bad key), the grace/fail state machine, the latency map |
| `apps/web` full `bun test` | 1,448 pass, 0 fail (1,429 before + 19) |
| `check-types`, `lint`, `check-workspace-boundaries`, `check-cycles`, `check-nexload-adoption`, `check-doctrine-names`, `check-design-tokens` | exit 0 each |
| `pnpm build:ci` | not seen to its end in that run; exit 0 in the review afterwards |
| The pure helpers with a temporary script and a real ed25519 key (not the module, and no page) | `0 → normal`, `-1 → suspend`, `250 → delay(250)`; 7 h stale `→ delay(2000)`; 80 h stale `→ suspend`; a healthy body checked against another key `→ rejected:signature` |
| No slowdown with `LICENSE_ENFORCE` off (rig, phone, vs the build before this module) | home LCP 3,176 → 3,152, listing 3,100 → 3,088, product 3,012 → 3,008, article 2,800 → 2,744, cart 2,752 → 2,796; scriptKb and CLS unchanged |

**Correction.** A review ran this module with `LICENSE_ENFORCE=on` for the first time, on the production build: a verdict of `-1` changed no page. The state was a variable of the module, and the build made three copies of it. The awaited delay in the root layout also broke the render of stored pages. The repair, and what the same run shows now:

- The state stands on `globalThis`. The layout asks a cached read with the tag `storefront` (`isShopSuspended`), and the delay moved to `realVisit()`, where pages for one visitor begin.
- `-1`: the notice on all 13 kinds of pages that were asked, the login and a missing address too; health answers 200. `1500`: cart, checkout, orders and both result pages wait 1.5 s, stored pages do not. `0`: everything is back. No refused render in the log.
- A restart after a suspension opens the shop again. An answer with another nonce is rejected 17 of 17 times; with short windows the shop then slows down and is suspended.
- Limits: the grace time starts again with each restart, a suspended page answers 200, and the central server itself does not exist yet.

## Remaining route (re-phased 2026-12-31, after the license and courier-zone changes)

The path changed a lot (phases 8 and 9 were added). What is left, in order:

- **R1 — Storefront end to end on the new shipping model.** Confirm in the browser: the address form takes a free city (the delivery area is open now that the courier has no city list), the checkout offers the courier with its zone fee for an address inside a ring and not for one beyond the rings, and pickup still works.
- **R2 — Module smoke (old phase 7).** One pass per module: sign-in, cart, checkout, payment, orders, search, wishlist, stock alert, review, return, contact, and platform (a CMS edit reaches the storefront, health answers).
- **R3 — Panel review (old phase 6).** A table of screen, role, result and fix, the courier zone form included.
- **R4 — Close the look (old phase 4).** The checkable look leftovers and a fresh home measurement; mark the plan's phase-4 table rows.
- **R5 — Handover (old phase 10).** The final report, and every check plus build:ci once more.
