# What feels bad in the shop

The list of task 21 of [the plan](2027-01-01-web-tanstack-query-and-first-screen.md): five walks over the running shop (build of `cf22e26`), each row with its decision, then the repairs. Paths are below `apps/web/src`.

## State

| Task | State |
| --- | --- |
| 22.1 Cart after a sign-out | done: 856c003, 9a68e77, a8645c0, 001f460. Found on the way: a waiting change was sent after the sign-out. New text: «از حساب خود خارج شده‌اید. دوباره تلاش کنید.» |
| 22.2 The listing answers a press | done: a57b081, dc5112a, c561467. Sign of waiting after 178 ms, page 2 starts 12 px below the bar. The page goes up only after a turned page or when nothing of the new results is in view |
| 22.3 What moves, and what answers a finger | done: 63703a6, 94bd1f8, 1bc4241, 4a25b54, de541cb |
| 22.4 The message and long words | done: 5134cd6, 68b8f90, 8926c38. In the menu from the side the messages stay below the bar: its close button is at the very top |
| 22.5 Skeletons on the way to a purchase | done: dbb6352, b967b75, 7188ab3. Listing, product, cart, checkout and payment result have no loading.tsx: the boundary of their page is the skeleton |
| 22.6 Skeletons of the other pages | done: 790d691, 81424b9. No skeleton for /contact: the page has no boundary and never waits. The neutral panel of the dashboard is 420 px |
| 22.7 Shelf and product sheet keep their room | open |
| 22.8 The two carousels | open |
| 22.9 The cart page | open |
| 22.10 The checkout page | open |
| 22.11 Sign-in | open |
| 22.12 Orders | done: 5503367, 0456b28, 71e2c7c |
| 22.13 The dashboard and the profile form | open |
| 22.14 The search field | open |
| 22.15 Magazine filter, contact form, footer links | open |
| 22.16 Wishlist and addresses | open |
| 22.17 Focus rings and small targets | open |
| 22.18 The long tasks of the listing | done: 5e66a96. Member on /shop, 20 loads, 4x: median 182 -> 126 ms, worst 408 -> 194, over 200 ms 9 -> 0. «فیلترها» stays at about 165 ms at 4x: splitting its context gains 10 to 20 ms for four files, and the button answers at once |
| 22.19 What the reviews left | open |

## Known before the walks

| Found | Decision |
| --- | --- |
| One generic skeleton for every route | 22.5, 22.6 |
| A skeleton flashes for a short wait | 22.5: invisible for 150 ms |
| `transition-all` in five files | 22.3 |
| The dots of the carousels change their `width` with a transition | 22.8 |
| `.unfold` moves `grid-template-rows` | Keep it on the phone. In the dialog of the desktop 7 to 9 of 11 frames were over 32 ms: 22.3 |
| `hover:scale` behind `(hover: hover)` | Already so in the built CSS. Nothing to do |
| `active:scale-95` in two places only | 22.3 |

## The walks

### Walk 1: Home, magazine, article

| # | Where | What the visitor feels | Cause | Proof | Decision |
| --- | --- | --- | --- | --- | --- |
| 1-1 | Back to `/` or `/blogs`, 390 and 1280, anyone | Back does not return to the place: the page glides there for 0.6 to 0.75 s, from the top (or from the scroll of the page just left) | `styles/globals.css:151-155` (`html { scroll-behavior: smooth }`); `data-scroll-behavior` (`modules/site-chrome/root.layout.server.tsx:57`) makes Next jump on a forward navigation only, not on a restore | 3 of 3 at each size, footer link then Back: final scroll reached after 727 to 766 ms (390), 591 to 622 ms (1280); 33 ms with reduced motion; forward is instant | 22.3 |
| 1-2 | `/` (and article related parts that use the class), all | After the skeleton the screen goes almost white and the sections, hero photo included, fade in. On every Back to `/` they fade in again | `styles/globals.css:672-691` (`.section-animate`, 0.45 s from opacity 0), on every section of `modules/landing`, `catalog`, `reviews`; a page kept by Activity restarts CSS animations when shown | Back, 3 of 3: categories at opacity 0 at 75 ms, 0.44 at 135 ms, 0.9 at 260 ms, 1 at 460 ms. Strip home-1280-guest.jpg: blank at 1500 ms, grey hero at 1600 | 22.3 |
| 1-3 | `/` product shelves, slow or failed | On a category press the page below jumps twice: at 1280 the skeleton is 300 px taller than the shelf; a failed load pulls everything up | `modules/landing/_shelves.comp.client.tsx:25-35` (two rows, ten cards at every width), `:63-69` (short error box); `modules/catalog/product-card.skeleton.tsx` | Section height with 2 s delay: 1280 473 -> 773 -> 473 (all 7 categories), 390 703 -> 667 -> 703. Aborted: 1280 473 -> 330, 390 703 -> 320 | 22.7 |
| 1-4 | `/`, `/blogs`, article, 390, filled cart | The last line of the footer (the copyright) can never be read: the bottom bar lies on it | `modules/site-chrome/footer.comp.server.tsx:85` (`py-24`), `:146`; the comment there accepts it | Scrolled to the end: last line ends at y 724, bar starts at y 698 (130 px high). Picture: footer ends with the legal links behind it | 22.9 |
| 1-5 | Article carousels on `/`, `/blogs`, article; all | Dots lie: a press on the last dot runs the pill back to the first and through all, and ends on another dot. The last dots can never be reached | `modules/articles/_carousel-scroll.hook.client.ts:41-60, :77` (nearest slide on every scroll event, last slides never reach the start); `modules/articles/carousel.comp.client.tsx:54` (one dot per article) | 390, dot 6 of 6: active index 5,0,1,2,3,4 and stays 4. 1280: stays on dot 4 of 6; dot 5 pressed at the end lights it while nothing moves. Article page: dot 3 of 3 ends on dot 2 | 22.8 |
| 1-6 | `/`, 390, member and guest | The page looks ready, but a press gets no answer for about 1 s (it is kept and runs late) | Hydration of the whole home page (`MessagePort.onmessage`, feel-1.txt); file not isolated | CPU x4, 150 ms latency, 3 member and 3 guest loads: hero visible at 1.1 to 1.35 s, menu not yet hydrated, tap -> sheet after 901 to 1100 ms; long tasks up to 414 ms. The 979 ms of feel-1 was five groups at once and was not reproduced | 22.3 gives the press its answer by CSS, before React is there. The press itself waits for React and is kept. Task 23 measures it again |
| 1-7 | `/blogs` filter and search, slow or failed | A category press changes the chip but the old list and count stay for the whole wait, with no sign. When it fails, the old list stands under the new chip; only a toast, no retry | `modules/articles/list.feature.client.ts:57-58, :78, :84-96` (no pending or failed state returned); `modules/articles/_catalog.comp.client.tsx` | 2 s delay, at 500 ms: 6 cards, «۶ مقاله», chip «ایده و چیدمان»; no bone, no dim. Aborted: chip «راهنمای خرید», previous list (0 articles) stays | 22.15 |
| 1-8 | First load of `/`, `/blogs`, article; all | A banner and six cards stand for one page that has a hero and category tiles, and for one that is an article; then everything is replaced | `shared/ui/route-loading.comp.tsx`, `app/(storefront)/loading.tsx`, `modules/articles/index-route.page.server.tsx:29`; `ArticleSkeleton` exists but the generic one shows first | Strips home-390-member 700-1900 ms, article-390-member 500-900 ms, magazine-390-guest 700-1200 ms | 22.5, 22.6 |
| 1-9 | `/`, `/blogs`; phone and desktop | Category tile, shelf chip, «مشاهده همه», «همه مقالات», «مشاهده همه تخفیف‌ها» show nothing while pressed | `modules/catalog/_category-item.comp.tsx:13`, `modules/landing/_shelves.comp.client.tsx:53-56, :100-120`, `shared/ui/section-heading.comp.tsx:23`, `modules/landing/_offers.comp.client.tsx:34` | Mouse held 220 ms at 1280: no change of colour, scale or opacity on any of them (article and cart buttons do change) | 22.3 |
| 1-10 | `/` reviews, reduced motion | The two review rows stand still and are cut: most reviews cannot be reached | `styles/globals.css:731-735` with `modules/reviews/testimonials.comp.tsx:69` (`overflow-hidden`) | 1280: each row 4752 px in 1232 px, `animation: none`, `overflow-x: hidden` | 22.3 |
| 1-11 | `/`, keyboard, 1280 | Focus disappears: hero, the 8 category tiles, card picture and card title show no ring; the FAQ questions remove theirs too | `modules/landing/_hero.comp.client.tsx:46`, `modules/catalog/category-showcase.comp.tsx` (link `focus-visible:outline-none`), `modules/catalog/product-card.comp.client.tsx`, `modules/landing/_shelves.comp.client.tsx:103`, `_faq.comp.client.tsx:48` | Tab walk: computed outline and shadow none on hero, tiles, card buttons and titles; chips and FAQ from the code | 22.17 |
| 1-12 | Both carousels, 390 | The dots are almost impossible to hit; a miss on the hero opens the slide's link | `modules/landing/_hero.comp.client.tsx:87`, `modules/articles/carousel.comp.client.tsx:61` | Hero dot 6x6 px, article dot 8x8 px, 6 px apart (rule: 44x44) | 22.8 |
| 1-13 | Both carousels, reduced motion | The slides still fly across for about 0.4 s | `modules/landing/_hero-carousel.hook.client.ts:39`, `modules/articles/_carousel-scroll.hook.client.ts:86` (`behavior: "smooth"` beats the CSS) | Reduced motion, hero scrollLeft every 80 ms: 0, -73, -515, -1430, -1884, -2130 | 22.8 |
| 1-14 | `/` hero, dot press over two slides | The pill jumps to the dot, back to the middle one, forward again | `modules/landing/_hero-carousel.hook.client.ts:22-24` (observer sets each slide it passes) | Active index 0 -> 2 -> 1 -> 2 (390 and 1280), and 2 -> 0 -> 1 -> 0 | 22.8 |
| 1-15 | `/` product sheet, 390 | The sheet rises at one height, then grows another 157 px | `modules/catalog/_quick-view-body.comp.client.tsx` (`Unfolding` parts the skeleton keeps no room for) | 3 of 3: top 285 -> 128, height 559 -> 716 in about 230 ms, smooth. Pictures of both states | 22.7 |
| 1-16 | Article, 390, long content | A long address or word in the text is cut off at the edge | `styles/globals.css:224` (`.rich-text` has no wrapping rule) | Injected a long link and words: article 358 px wide, content 524 px, cut | 22.4 |
| 1-17 | `/`, `/blogs` chips and small links, 390 | Small targets | `modules/landing/_shelves.comp.client.tsx:82, :108`, `modules/articles/_catalog.comp.client.tsx` (`min-h-10`) | Shelf chips and «مشاهده همه» 36 px, magazine chips 40 px (rule: 44) | 22.17 |
| 1-18 | `/` hero, touch screen 640 px and wider | Invisible arrow buttons lie on the banner: a press near its edge slides instead of opening the link | `modules/landing/_hero.comp.client.tsx:17-18, :67` (`opacity-0`, shown by hover only) | Code only | 22.8 |

### Walk 2: Listing, product

| # | Where | What the visitor feels | Cause | Proof | Decision |
| --- | --- | --- | --- | --- | --- |
| 2-1 | All listing routes, both sizes, all | After a filter, sort or category press only the pressed control changes. Old products and the old count stay with no sign of waiting; the sheet button still says «مشاهده ۲۵ کالا» and later jumps to «۰ کالا». | `pending` is provided (`modules/catalog/_listing.provider.client.tsx:33`, from `_navigation.provider.client.tsx:45`) and no component reads it. | Server answers delayed 2 s: 3 filters pressed, 700 ms later count and button unchanged. `grep pending`: no reader. | 22.2 |
| 2-2 | `/shop`, 390, member | Shortly after the products appear the page freezes; presses and scrolling do nothing. | One task in TanStack Query's batched notify (`setTimeout` flush in chunk `2owd-etrs3_jb.js`, char 14050). Which components it re-renders is not proven. A likely part: every `ProductCard` reads the whole cart context (`modules/catalog/variant-buying.feature.client.ts:22`, value at `modules/carts/cart.provider.client.tsx:153`). | CPU 4x, member 0031: 1020, 359, 399 ms (load 5.0 to 5.7); member 0001: 556, 551, 329 ms (load 6 to 7). Guest, 3 runs: no frame script over 300 ms. | 22.18 |
| 2-3 | `/shop`, `/shop/results`, both sizes, all | The category strip fades in, disappears and fades in a second time, 0.5 to 1 s later, while the products stand still. | `AddressState` draws the fallback and then `WithQuery` as different trees (`modules/catalog/_address-state.provider.client.tsx:28`), so the strip is mounted again and `.section-animate` (0.45 s from opacity 0) runs again (`_category-strip.comp.client.tsx:11`). | CPU 4x, per-frame log: first element opacity 1 at about 1000 ms, new element opacity 0 at about 1500 ms, in all 4 `/shop` runs (2 sizes, guest and member). `listing-390-member.jpg` 4500 ms, `listing-1280-guest.jpg` 2700 ms. | 22.3 (the animation goes, so mounting twice shows nothing) |
| 2-4 | All listing and product routes, both sizes, all | First paint is a banner with six cards, which is neither the listing nor the product page; it flashes for 0.1 to 0.4 s and then the real layout replaces it. | `app/(storefront)/loading.tsx:4` draws `shared/ui/route-loading.comp.tsx` also into the stored HTML; no delay before it shows. | Stored HTML of `/shop` and of a product holds it. Skeleton visible, 3 runs, CPU 1x (load 2.6 to 3.5): `/shop` 228, 243, 30 ms; product 192, 165, 20 ms. CPU 4x: 404, 103, 154 / 142, 316, 101 ms. Strips: visible for about 1.3 s under 5 groups. | 22.5 |
| 2-5 | Listing, page 2 and later; 390 and 1280 | Press «۲»: the visitor stays at the bottom and the new page starts above the screen. On the phone the product row also keeps its sideways position, so page 2 opens at its end. The same on desktop when a filter near the bottom of the panel gives 0 results: a blank column, the message is above the screen. | `router.push(href, { scroll: false })` for every action (`_navigation.provider.client.tsx:62`); the grid element is reused (`listing.page.server.tsx:55`). | 390: results top at -431 px after the press; `scrollLeft` -285 before and on page 2. 1280: top -518 px. Zero results at scrollY 817: no message in view. | 22.2 |
| 2-6 | Listing, 390, all | «فیلترها» answers late: the sheet starts about 0.2 s after the tap. | `setFiltersOpen` changes the context of the whole listing (`_navigation.provider.client.tsx:90`, `_listing.provider.client.tsx:33`), and the sheet content mounts in the same task. That this is the main cost is not proven. | CPU 4x, tap to second frame, 3 runs: guest 253, 213, 205 ms; member 201, 182, 229 ms (load 5 to 6). Earlier run under 5 groups: 416 ms. | 22.18 |
| 2-7 | Product sheet from a card, 390, all | The sheet opens with a skeleton, then grows by about a quarter of the screen: title and close button move up under the eye. | `AwaitedBody` and `AwaitedFooter` keep no room for thumbnails, description and variants (`_quick-view-sheet.comp.client.tsx:23-45`; they `unfold` in `_quick-view-body.comp.client.tsx`). | Sheet 559 to 783 px, top y285 to y64; layout shift 0.20 in 230 ms. | 22.7 |
| 2-8 | Filters, sheet at 390 and panel at 1280, all | «فقط موجود» and «فقط تخفیف‌دار» look like plain text; there is no box to be seen until one is ticked. | `Checkbox.Control` is `bg-default/30` on a `bg-default/60` tile, or on white in the panel (`_filter-check.comp.client.tsx:20`). | Box 16 px present, colour alpha 0.3 of oklab 0.967 on alpha 0.6 of the same; picture of the sheet shows no box. | None: `bg-default/30` is the box of the demo, and the demo decides the look. Listed for the owner |
| 2-9 | Category among the later ones, 390, all | After choosing «میز کار» (12th) nothing on screen says which category is shown: the strip shows the first four, none marked; in the reopened sheet the chosen chip is off screen. | Neither row scrolls to the chosen item (`_category-strip.comp.client.tsx:12-29`, `_filter-sheet.comp.client.tsx:32`). | Picture: `/shop/c/desk`, strip unmarked, heading unchanged, «۷ کالا». | 22.2 |
| 2-10 | Header search, both sizes (tried at 1280), all | Typing shows nothing until the answer comes; a failed search closes the list without a word, so the shop seems to have nothing. | `modules/search/live-search-bar.comp.client.tsx` has no pending state; `_suggestions.util.ts:88` maps `error` to null. | Answers delayed 2 s: at 300 ms and 1500 ms no panel, no spinner. Requests aborted: list gone, `aria-expanded=false`. | 22.14 |
| 2-11 | Sheets with a message, 390, guest and member | The message at the top lies over the sign-in sheet or product sheet and hides its close button (and the sheet title). | `.toast-region--top` stands 0.75 rem under the site bar, above everything (`styles/globals.css:483-491`). | Pictures: guest heart, sign-in sheet's X hidden; bell on a sold-out mug, title and X half hidden. | 22.4 |
| 2-12 | Product sheet as dialog, 1280 | The dialog grows in steps, not smoothly, when the product arrives. | `.unfold` animates `grid-template-rows` inside a centred dialog over a blurred backdrop (`styles/globals.css:456-478`). | CPU 1x, 3 runs: 7 to 9 of 11 growth frames over 32 ms (up to 58 ms), load 1.3 to 3. On the phone sheet at CPU 4x only the first frame (64 to 76 ms). | 22.3 |
| 2-13 | Listing, both sizes, all | A press on a category tile, a filter or brand chip, a card photo or a checkbox shows no answer of its own; sort buttons and «افزودن» do. | No `:active` style: `_category-strip.comp.client.tsx:19`, `_filter-panel.comp.client.tsx:49,85`, `_filter-sheet.comp.client.tsx:37`, `product-card.comp.client.tsx:66`. `_category-item.comp.tsx:13` has `transition-all duration-300`. | 1280, mouse held down 250 ms: no change of transform, colour or opacity on those five. | 22.3 |
| 2-14 | Product count field, both sizes, member | Type 999 and leave the field: it shows «25» in Latin digits among Persian ones. | Inside React Aria's `NumberField` after it clamps to `maxValue` (`shared/ui/quantity-counter.comp.client.tsx`); not traced further. | `input.value` "25" 2 s after blur; after an emptied field «۲۵». Typed with a Latin keyboard. | 22.9 |
| 2-15 | Listing, 390, guest, no line | A sort press while offline replaces the shop with the browser's own error page. | Next's fallback to a full load when the request of the press fails; `_navigation.provider.client.tsx:62`. | `setOffline(true)`, press «گران‌ترین»: `chrome-error://chromewebdata/`. A failed request with a line up recovers by a full load. | None: without a line no page of the shop can be read, and the browser says so. A failed request with a line recovers by itself |
| 2-16 | Product page, 390, long data | A very long word in a title (model code) runs out of the panel and is cut. | `<h1>` without wrapping (`_product-details.comp.client.tsx:155`). | Text put into the DOM: second line cut at the screen edge; page does not scroll sideways. | 22.4 |

### Walk 3: Cart, checkout, payment

| # | Where | What the visitor feels | Cause | Proof | Decision |
| --- | --- | --- | --- | --- | --- |
| 3-1 | /cart, both, all | Three layouts in a row: a banner with six cards, then four cart cards, then the real cart. The page shrinks by more than half | `apps/web/src/app/(storefront)/loading.tsx:4` (no `cart/loading.tsx`); `modules/carts/_page.skeleton.tsx:8` always 4 cards | 390, 3 of 3: route skeleton 1136 px, cart skeleton 952 px, content with one line 436 px; feel-3 `cart-390-guest.jpg` | 22.5 |
| 3-2 | /payment/result (and /checkout), both | Banner and six cards flash, then one small card | Same root `loading.tsx`; `modules/checkout/payment-result-route.page.server.tsx` fallback `h-52` (208 px) | 390, 3 of 3: 1136 px against a card of 292 px; feel: 436 px apart at 1280 | 22.5 |
| 3-3 | /checkout, 390, member | After «ادامه به مرحله پرداخت» the step changes above the screen. Only the button's label changes in view; «مرحله نهایی پرداخت» is not seen | `modules/checkout/_steps.feature.client.ts` `proceed` (`setStep("payment")`), nothing scrolls or moves focus; `panel.comp.client.tsx` | scroll 805 before, 343 after (only clamped by the shorter page); `step2.png` shows the end of the step card | 22.10 |
| 3-4 | any page, both, member who signed out in another tab while a change was on its way, this tab in the background | The header and the bottom bar show the signed-out person's count (and subtotal) until the tab is shown again. In a visible tab: no, the next read replaces it at once. The cart page itself stays "empty", its lines do not come back | `modules/carts/_state.service.ts` `server-confirmed` applies the cart even after `reset`; `_loader.service.ts` `changedElsewhere` reads only a shown tab | Answer held 6 s, sign-out meanwhile, `visibilityState` faked as hidden: at 6.07 s the link reads «مشاهده سبد خرید (۱۰ کالا)» and stays. Same run visible: never | 22.1 |
| 3-5 | /checkout, 390, member | «اعمال» only turns grey for seconds, no spinner or text; the focus falls to the page | `modules/checkout/_summary.comp.client.tsx` discount `Button` uses `isDisabled` only, `Input` `disabled={!can.choose}` | each call held 1.5 s: at 100 ms and 2.5 s the same grey button, no sign of work; focus on `BODY` | 22.10 |
| 3-6 | /checkout, 390, member, payment refused or not started | The message appears above the pay button and pushes the button under the black bottom bar | `modules/checkout/_message.comp.client.tsx` focuses only the message | `result.png`: button cut off behind the bar | 22.10 |
| 3-7 | /cart, both | After the bin, keyboard and screen reader are back at the start of the page | `modules/carts/_line.comp.client.tsx` removes the focused card; nothing takes the focus | `document.activeElement` is `BODY` after the last removal | 22.9 |
| 3-8 | /checkout, 390 | A wrong code: only a toast at the top, far from the field. After it goes, the field looks as before | `modules/checkout/panel.feature.client.ts:145` `tellWrongCode` tells only (its comment says "marks only the field") | `co-bad.png`, `step2.png` | 22.10 |
| 3-9 | /checkout, 390 | Address and shipping cards give no answer to the finger but their colour (none on hover-less touch before the click) | `_details-step.comp.client.tsx`, `_shipping-options.comp.client.tsx`: plain `button` with `transition-colors` only | source | 22.3 |
| 3-10 | /cart, both | A change that crosses a quantity-price step shows a total at the old unit price, then the total jumps | `modules/carts/_state.service.ts` `visibleCart`: `lineTotal = item.unitPrice * quantity` | source; the unit price of the tote went 149,000 to 104,300 at high counts | 22.9 |

### Walk 4: Profile

| # | Where | What the visitor feels | Cause | Proof | Decision |
| --- | --- | --- | --- | --- | --- |
| 4-1 | /profile?tab=orders, order card that is closed, 390, member | Tap «درخواست مرجوعی» (or «ثبت حساب بازگشت وجه»): nothing happens for seconds, then the sheet jumps in. | modules/orders/_card.comp.client.tsx:49-56: `ensureDetail()` has no pending state; `returns.isOpening` starts only after it | Order requests delayed 2 s, 3 runs: card unchanged 400 ms after the tap, sheet after 4298 to 4333 ms | 22.12 |
| 4-2 | /profile, all tabs, 390 and 1280, member | Two different skeletons one after the other: first a banner with six product cards, then the dashboard one (or the content). | app/(storefront)/loading.tsx:4 is the outer boundary, profile/loading.tsx is nested inside it (both are in the HTML stream: storefront fallback, then «داشبورد کاربری») | feel-4 sheets: generic 800-1300 ms (390) and 1000-1600 ms (1280), then dashboard. Own runs, 3 each, 4x CPU: generic skeleton (1136 / 1078 px) from about 430 to 800 ms on load; 270 to 630 ms on a link from /shop (2 each) | 22.6 |
| 4-3 | /profile?tab=wishlist, addresses, profile, 390 (reload, link, return from sign-in) | The open tab is off the screen or cut in half; the row does not say where one is. | modules/account/dashboard.comp.client.tsx:65: the scrolling row is never scrolled to the selected tab | Selected tab at x -39..82 (wishlist), -166..-45 (addresses), -295..-172 (profile); scrollLeft 0 | 22.13 |
| 4-4 | /profile?tab=wishlist, both sizes, member | Every product on the wishlist shows an empty heart («not wished»), then all turn red. A press in that time would add, not remove. | shared/lib/wishlist.hook.client.ts:147 (`isWished ?? false`) although the page knows these are wished | List GET delayed 2.5 s: `aria-pressed` false,false up to 2.5 s, true at 4.5 s | 22.16 |
| 4-5 | /profile?tab=orders, filter, both sizes | «در حال آماده‌سازی», «در انتظار پرداخت» or a member without orders: the page under the filter is empty, no word. | modules/orders/panel.comp.client.tsx:34-45: no branch for `shown.length === 0` | 0 cards, panel text is the filter buttons only | 22.12 |
| 4-6 | /profile, overview and addresses, both sizes, long data | An address without spaces (link, code, Latin run) runs out of its card and off the screen. | modules/account/_addresses-tab.comp.client.tsx:73 and _overview-tab.comp.client.tsx:67: no wrapping rule | a2.jpg, third picture: text starts left of x=0 | 22.4 |
| 4-7 | Order, profile and address sheets and forms, 390 | The message at the top lies over the title, text and half of the close button of the sheet it belongs to. | shared/ui/show-toast.util.client.ts + styles/globals.css:488-491: the region stands below the site bar, also while a sheet is open at top 48 px | p-s.jpg pictures 2 and 3 (toast y 88-136, close button y 69-101); a.jpg pictures 2-5 | 22.4 |
| 4-8 | /profile?tab=orders, card opens or tab opens, both sizes | The invoice box is one small line «در حال دریافت فاکتور...», then grows at once; everything below jumps. «روش ارسال» appears late and pushes the amount across. | modules/orders/_card.comp.client.tsx:71 and 95-103 | Detail delayed 2 s: card 276 to 484 px (first card), 276 to 582 px in one step | 22.12 |
| 4-9 | /profile?tab=profile, both sizes | A wrong email, number or password gives only a message at the top; no field is marked, focus stays on the button. Return and refund forms mark the field. | modules/account/profile.feature.client.ts:49, password-change.feature.client.ts:52; `ProfileField` has an `error` prop that is not used | pr.jpg pictures 1 and 2 | 22.13 |
| 4-10 | Profile, address, pay, both sizes, slow line | «ذخیره تغییرات پروفایل», «ذخیره آدرس» and «پرداخت دوباره» only turn pale: no word, no spinner. Password, sign-out and cancel say «در حال ...». The address save is two calls, so it stays pale twice as long. | _profile-tab.comp.client.tsx:42; _address-sheet-body.comp.client.tsx:81; modules/orders/_card.comp.client.tsx:126 | pr.jpg picture 2, a2.jpg pictures 1-2; 2 s per call: label unchanged, sheet still open after 3.6 s | 22.13 (saves), 22.12 (pay) |
| 4-11 | /profile?tab=profile, both sizes | Type a new name, look at another tab, come back: what was typed is gone. | dashboard.comp.client.tsx:100: the panel unmounts and `useAccountProfile` state with it | Draft «نگار جعفری آزمایش» reads «نگار جعفری» after overview and back | 22.13 |
| 4-12 | /profile?tab=profile, both sizes | Enter (the keyboard's «Go») in any field does nothing. | _profile-tab.comp.client.tsx:32-81: fields stand in `div`, no `form` | No request after Enter in name and new password | 22.13 |
| 4-13 | /profile overview, addresses tab, both sizes | Pressing an address card gives no answer (all buttons around it shrink), and the chosen card grows slowly. | _overview-tab.comp.client.tsx:58 and _addresses-tab.comp.client.tsx:52: `transition-all duration-300` | Held mouse: transform none; other buttons 0.98. transition `all 0.3s` | 22.3, 22.16 |
| 4-14 | /profile overview, both sizes | The ring of the chosen address touches and covers the bottom of «مدیریت آدرس‌ها». | _overview-tab.comp.client.tsx:50: no space between the head row and the list | Button bottom 468.4 px, card top 468.1 px | 22.16 |
| 4-15 | /profile?tab=wishlist, slow line | The heart empties but the card stays until the shop answers, then vanishes and the others jump; focus goes to the page body. | modules/account/wishlist.feature.client.ts:28 with shared/lib/wishlist.hook.client.ts:106 (no optimistic write) | 2 s delay: 6 cards 120 ms after the press, unchanged positions | 22.16 |
| 4-16 | Return sheet and every sheet on 390 | Small targets: remove-photo 32x32 px, close button of a sheet 32x32 px, stars 40x40 px. | _return-photo-picker.comp.client.tsx:39; shared/ui/bottom-sheet.comp.client.tsx:260; modules/reviews/_rating-input.comp.client.tsx:27 | Boxes measured 32x32 (rule: 44x44) | 22.17 |
| 4-17 | /profile, after cancelling an order, deleting an address | Keyboard focus is lost (back at the top of the page). | The pressed button leaves the page: modules/orders/_card.comp.client.tsx:141, modules/account/delivery-address.feature.client.ts:142 | `document.activeElement` is BODY after both | 22.12, 22.16 |
| 4-18 | /profile?tab=orders, addresses, profile, load | The skeleton is always the overview layout, whatever tab the link asks for, and it shows at once even for a 0.3 s wait. | modules/account/dashboard.skeleton.tsx:4-56; no delay rule in globals.css | By code; feel-4: skeleton 1078/938 px against content 652/799 px | 22.6 |

### Walk 5: Sign-in, small pages, what stands on every page

| # | Where | What the visitor feels | Cause | Proof | Decision |
| --- | --- | --- | --- | --- | --- |
| 5-1 | Sign-in (page and sheet), code step, guest | A wrong code leaves the six boxes full and drops the focus, so the keyboard closes. The visitor must tap the boxes and delete six digits by hand; typing on replaces only the last digit and sends again | modules/auth/_flow-state.util.ts (`otp-refused` keeps `otp`); modules/auth/_otp-step.comp.client.tsx:30 (`isDisabled={isBusy}` takes the focus away); auth-flow.feature.client.ts:146 | After the answer `document.activeElement` is BODY, value still 111111; typing 222222 gave 111112 | 22.11 |
| 5-2 | Same, failed or slow line | With no connection the toast says "the code is wrong" and the boxes turn red, although the shop never saw the code | auth-flow.feature.client.ts:160 (every error goes to `refuseOtp("کد تایید اشتباه است")`; the same at :208 and :256 path) | Request aborted: title "کد تایید اشتباه است", text "ارتباط با سرویس فروشگاه برقرار نشد" (shots/b-failed.png) | 22.11 |
| 5-3 | Sign-in sheet, any page, phone | Back (the gesture) does not close the sheet: it leaves the page under it | modules/auth/_modal.comp.client.tsx:19-26 and account-gate.feature.client.ts:15: own open state, no history entry (the menu and the address sheet go through `OverlayProvider`) | Home, then contact, menu, sign-in, Back: address is `/`, sheet gone | 22.11 |
| 5-4 | Every sheet with a toast, phone | The toast lies over the sheet: on a scrolled page it covers the lower half of the close button; on the page top it covers the step heading and, on the new-password step, the sentence that says the password is optional. With the keyboard open the same | styles/globals.css:488-491 (`top` = end of the site bar, whatever lies above the bar) | Scrolled contact: toast y 88-156, close button y 69-101, x overlaps; set-password in sheet | 22.4 |
| 5-5 | Footer links terms and privacy (and every `idle="nothing"` footer link), phone | A press shows nothing for as long as the line takes: same page, same scroll, no bar, no pressed state; then it jumps | modules/site-chrome/footer.comp.server.tsx:103,133 (`idle="nothing"`, no pending state, no `active:` style) | 2 s delay on the route: address and page unchanged for 2048, 2036, 2033 ms (3 runs). /contact, /blogs, /shop changed within 100 ms | 22.15 |
| 5-6 | Every page, search field (header and menu) | A slow search shows nothing at all, and a failed one shows nothing for ever: no "searching", no "failed" | modules/search/_suggestions.util.ts:85-88 (`loading` without an earlier list and `error` both give null); live-search-bar.comp.client.tsx:156 | Delayed 2.5 s and aborted requests: nothing under the field | 22.14 |
| 5-7 | /contact, /terms, /privacy, any size | First load and slow change show a banner and six cards that never come; the text then stands elsewhere and much shorter | shared/ui/route-loading.comp.tsx; app/(storefront)/loading.tsx; modules/content/legal-route.page.server.tsx:39 | feel: privacy height 1078 -> 409 px (1280), 1136 -> 491 (390); strips contact-390 900-1300 ms, privacy-390 600-1100 ms | 22.6 |
| 5-8 | Every page, text fields, phone and desktop | Long text runs under the clear button and the magnifier | modules/search/live-search-bar.comp.client.tsx:137-138 (`pe-11 ps-4` loses against HeroUI's input padding) | Computed padding 16px left and right; the cross lies on the words | 22.14 |
| 5-9 | /contact, phone | Send with empty fields: only a toast, no field is marked or focused, and the toast covers the name field it speaks of | modules/inquiries/contact-form.feature.client.ts:36; contact-form.comp.client.tsx | g-contact-empty.png; focus stays on the button | 22.15 |
| 5-10 | Header, footer, plain links and buttons, touch | A press answers nothing: logo, footer links, the green card's button on contact, not-found and error buttons, sign-in sheet links of the footer. HeroUI buttons and the bottom bar do answer | Only `active:` in app code: _bottom-navigation.comp.client.tsx:41 and reviews/_rating-input.comp.client.tsx:27 | Finger held 250 ms, element pixels unchanged: logo, footer link, promo button; changed: menu button, send button | 22.3 |
| 5-11 | /contact, after a failed send | The focus is lost (keyboard and reader start at the top of the page) | contact-form.comp.client.tsx (button `isDisabled={isPending}`) | `activeElement` BODY after the failed answer; text is kept | 22.15 |
| 5-12 | Every page, Android | Pinch zoom is switched off | modules/site-chrome/root.layout.server.tsx:42,45 (`maximumScale: 1`, `userScalable: false`) | meta: `maximum-scale=1, user-scalable=no` | None: the demo has the same two values. Listed for the owner |
| 5-13 | Any sheet closed by touch | A green focus ring stays around the menu button after the sheet is gone | Focus is returned to the opener (right) and drawn as focus-visible; styles/globals.css:183 | d-closed.png: ring on the menu button after the close button was tapped | 22.17 |
| 5-14 | /no-such-page, first load | The page is drawn in the fallback font and swaps to Peyda | _peyda-font.constants.ts:8 (`display: "swap"`), weight of the big digits possibly not preloaded | Strip not-found-390-guest 700-800 ms vs 900 ms | None: `swap` is right for a page nobody plans to open; text in the fallback font beats no text |

Not a finding: the pill of the bottom bar moves 500 ms with an overshoot. It is the motion of the demo and stays.

## The repairs

Order of work: 22.1, 22.2, 22.18, then 22.3 to 22.17, then 22.19. The long tasks of the listing stand on the way to a purchase.

Rules for all of them:

- The limit of three files counts files of source. Tests do not count, and neither does a class name that is taken out of a file because its rule is gone, nor a route file of one line.
- A test comes first and fails, wherever a browser or Bun can measure the fault. A browser test goes into the file of `apps/web/e2e` that owns the subject.
- An agent that misses a value stops and reports.
- New texts of the shop are only those that stand here.
- Motion: only `transform`, `translate`, `scale` and `opacity`, the curve `cubic-bezier(0.23, 1, 0.32, 1)`, and nothing moves with reduced motion.

### Task 22.1: Cart after a sign-out

Row 3-4. **Files:** `modules/carts/_state.service.ts`, `modules/carts/_server-sync.feature.client.ts`.

- `server-confirmed` for a variant without an entry in `pending` returns the state unchanged.
- An answer that arrives after a sign-out sets no `serverCartRef.current`.
- **Test:** the reducer: `reset`, then `server-confirmed`, leaves the cart empty. The sync: an answer held over a sign-out writes nothing, and the next person's first change starts from their own cart.
- **Proof:** `bun test src/modules/carts`

### Task 22.2: The listing answers a press

Rows 2-1, 2-5, 2-9. **Files:** `modules/catalog/listing.page.server.tsx`, `modules/catalog/_category-strip.comp.client.tsx`, a new client frame around the results (`_listing-results.comp.client.tsx`). The button of the filter sheet reads the same value: `_filter-sheet.comp.client.tsx`.

- While `pending`: the results have `aria-busy` and `opacity: 0.6`, 150 ms `ease-out` after a delay of 150 ms. Back to full at once, without a transition.
- «مشاهده … کالا» in the filter sheet has HeroUI's `isPending` for the same time.
- When new results arrive and their top is above the end of the site bar, the page goes at once (`behavior: "instant"`) to where their top stands 12 px below the bar. A visitor who sees the top keeps the place. Back keeps the place of Next: the jump belongs to the press, not to the arrival of a page.
- The sideways row of products starts at its first card after a press (`key` from the address of the results).
- Strip and chips of the sheet bring the chosen category into their row, at once, and never scroll the page.
- **Test:** Bun for the frame; e2e with an answer held for 1 s: sign of waiting within 300 ms, place after page 2 at 390 and 1280, chosen category in view.

### Task 22.3: What moves, and what answers a finger

Rows 1-1, 1-2, 1-6, 1-9, 1-10, 2-3, 2-12, 2-13, 3-9, 4-13, 5-10. **Files:** `styles/globals.css`, `modules/site-chrome/root.layout.server.tsx`, `modules/reviews/testimonials.comp.tsx`.

- `html` loses `scroll-behavior: smooth`, and the layout loses `data-scroll-behavior`. Back is at its place in the first frame.
- `.section-animate` and its keyframes go, and the class name goes out of every file. The demo fades the sections in, but the plan decides: price and photo never wait, and a kept page would play it again on every Back. Written into the pull request for the owner.
- One rule gives every link and button an answer, in the base layer so that a class can override it: while pressed `scale: 0.97`, 160 ms. What HeroUI draws as a button keeps its own answer, never both. A link in a line of text has no box that can shrink: it gets `opacity: 0.6`. A control that is disabled does not answer. Where a file has `transition-colors`, the scale must still move: test it on a category tile, a filter chip, the photo of a card, an address card, a footer link and the logo.
- `transition-all` in `_category-item`, `articles/carousel`, `landing/_hero`, `_overview-tab`, `_addresses-tab` becomes the properties that change; `scale-[1.008]` of the address card goes.
- `.unfold` from 640 px: height at once, `opacity` 200 ms and `translate: 0 8px`.
- Reduced motion: the rows of reviews can be scrolled by hand, and the second copy is hidden. The pause of the rows under the mouse stands behind `(hover: hover)`.
- **Test:** e2e: Back to `/` is at its place within 100 ms; a pressed tile, chip and footer link change within 100 ms with the slowed processor; reduced motion reaches the last review. Every review of motion applies.

### Task 22.4: The message and long words

Rows 1-16, 2-11, 2-16, 4-6, 4-7, 5-4. **Files:** `styles/globals.css`.

- While a sheet or dialog is open, the messages stand at `top: calc(env(safe-area-inset-top, 0px) + 0.5rem)`: in the strip above the sheet and not below the bar of the site. Not at the bottom: the button of the sheet stands there.
- `overflow-wrap: break-word` for the whole page, and `anywhere` for `.rich-text`. Where a flex child still pushes out, `min-w-0` at that place.
- **Test:** e2e at 390: the message of one and of two lines does not touch the close button of the sign-in sheet and the product sheet; a word of 60 letters in an address, a product title and an article stays inside its card.

### Task 22.5: Skeletons on the way to a purchase

Rows 1-8 (home), 2-4, 3-1, 3-2, and the delay of 150 ms. **Files:** the `loading.tsx` of the routes, one skeleton for each of `/` and `/payment/result`, `carts/_page.skeleton.tsx`, `globals.css`.

- The `loading.tsx` of `(storefront)` stands around every route and shows before the skeleton of the route itself. It goes. `/` moves into a route group of its own, so that its skeleton is only its own.
- Own skeletons: `/` (frame of the hero 21:10, eight category tiles in 4 and 8 columns, one band of cards), listing (frame, `ListingStripSkeleton`, filters, results), product (`ProductPageSkeleton`), cart (path, title, `CartPageSkeleton` with one line), checkout (`CheckoutPageSkeleton`), payment result (path, title, one card of 292 px, also as its inner fallback).
- A skeleton is invisible for its first 150 ms, by CSS. The content replaces it at once.
- Look into the HTML that the built server stores: the route's own skeleton stands there, and a stored page keeps its content in the first answer.
- **Test:** the test of `[data-page-frame]` in `e2e/navigation.e2e.ts` for each of these routes, same frame to 1 px at both sizes.

### Task 22.6: Skeletons of the other pages

Rows 1-8 (magazine, article), 4-2, 4-18, 5-7. **Files:** as 22.5 for `/blogs`, the article, `/profile`, `/contact`, `/terms`, `/privacy`; `shared/ui/route-loading.comp.tsx` goes when nobody uses it.

- `/blogs`: title, row of cards, grid. Article: `ArticleSkeleton`. Terms and privacy: path and one card, `max-w-5xl rounded-3xl`, 420 px. Contact: path, title, cards of 260, 200 and 420 px on a phone and 5 and 7 columns from `lg`. Profile: the row of tabs, and below it one neutral panel, because the address decides which tab opens.
- **Test:** as 22.5.

### Task 22.7: Shelf and product sheet keep their room

Rows 1-3, 1-15, 2-7. **Files:** `modules/landing/_shelves.comp.client.tsx`, `modules/catalog/_quick-view-sheet.comp.client.tsx`, `modules/catalog/_quick-view-body.comp.client.tsx`.

- The bones of a shelf have one row from `lg` and the height of the shelf to 2 px at both sizes. The box of a failed shelf has the same height, its content centred.
- The bones of the sheet keep room for what most products have: 40 px of photos, 64 px of text, 40 px of variants. A product with all of them grows by less than 40 px. A product without them may shrink by less than 40 px: where both cannot be had, growth counts more. Report the numbers of three products.
- **Test:** e2e with held answers: height of the section before, during and after a press; top of the sheet before and after the product.

### Task 22.8: The two carousels

Rows 1-5, 1-12, 1-13, 1-14, 1-18. **Files:** `modules/articles/_carousel-scroll.hook.client.ts`, `modules/landing/_hero-carousel.hook.client.ts`, and the two looks `articles/carousel.comp.client.tsx`, `landing/_hero.comp.client.tsx`.

- One dot for each place that the row can reach. During the travel to a pressed dot that dot stays marked, until `scrollend` or a finger on the row. Safari before 26.2 has no `scrollend`: a place that stands still for 100 ms counts too.
- With reduced motion the row jumps.
- The colour of a dot has a transition, its width changes at once. Each dot has a target of 24 x 44 px, without a change of its look.
- The arrows of the hero are gone for a coarse pointer.
- **Test:** Bun for the places; e2e: the last dot stays marked, a press over two slides marks no slide between.

### Task 22.9: The cart page

Rows 1-4, 2-14, 3-7, 3-10. **Files:** `modules/carts/_line.comp.client.tsx`, `modules/carts/cart.page.client.tsx`, `modules/site-chrome/footer.comp.server.tsx`.

- After the bin the focus goes to the title of the next line, then the one before, then the link of the empty cart.
- While a change is on its way the summary has `opacity: 0.6`, 150 ms, after 150 ms.
- Footer on a phone: `padding-bottom: calc(10rem + env(safe-area-inset-bottom, 0px))`, by the token of the safe area, so that the last line can be read over the bar of a filled cart.
- The count field shows Persian digits after a number over the stock. Find the cause in `quantity-counter.comp.client.tsx` first. If it is inside React Aria and needs more than a remount, stop and report.
- **Test:** e2e for focus, footer and digits.

### Task 22.10: The checkout page

Rows 3-3, 3-5, 3-6, 3-8. **Files:** `modules/checkout/panel.comp.client.tsx`, `modules/checkout/_summary.comp.client.tsx`, `modules/checkout/_message.comp.client.tsx`.

- After a change of step the page goes to the top of the step, at once, and its heading has the focus.
- «اعمال» has `isPending` with its spinner, and the field is `readOnly` and keeps the focus. The amounts have `opacity: 0.6` while they are read.
- A wrong code marks the field (`isInvalid`) with the sentence of the message below it, until the next key. The message at the top stays as in the demo.
- After a refused payment the message and the whole pay button are in view above the bottom bar.
- **Test:** e2e for the four, at 390.

### Task 22.11: Sign-in

Rows 5-1, 5-2, 5-3. **Files:** `modules/auth/_flow-state.util.ts`, `modules/auth/auth-flow.feature.client.ts`, `modules/auth/_otp-step.comp.client.tsx`; for Back `modules/auth/account-gate.feature.client.ts` and `_modal.comp.client.tsx`.

- A refused code empties the boxes, the boxes stay red until the next key, and the input has the focus again. While a code is checked the input ignores keys and keeps the focus.
- Only a refused code says «کد تایید اشتباه است». Any other failure says «ارتباط برقرار نشد», keeps the code and marks nothing.
- Back closes the sign-in sheet and stays on the page, through the same way as the menu and the address sheet. A sign-in that ends well leaves no entry behind that needs a second Back.
- **Test:** Bun for the state; e2e for Back, and for the focus with a mocked answer.

### Task 22.12: Orders

Rows 4-1, 4-5, 4-8, 4-10 (pay), 4-17. **Files:** `modules/orders/_card.comp.client.tsx`, `modules/orders/panel.comp.client.tsx`.

- «درخواست مرجوعی» and «ثبت حساب بازگشت وجه» have `isPending` from the press until the sheet stands. «پرداخت دوباره» says «در حال انتقال...» while it waits.
- A filter without orders shows «سفارشی با این وضعیت ندارید.» in the box of the empty wishlist.
- The invoice waits as a skeleton of its own shape, at least 300 px high, and the line of the delivery keeps its place.
- After a cancelled order the focus is on «جزئیات سفارش» of the same card.
- **Test:** Bun for the empty filter; e2e with a held answer.

### Task 22.13: The dashboard and the profile form

Rows 4-3, 4-9, 4-10, 4-11, 4-12. **Files:** `modules/account/dashboard.comp.client.tsx`, `modules/account/_profile-tab.comp.client.tsx`, `modules/account/profile.feature.client.ts` (with `password-change.feature.client.ts`).

- The chosen tab is in the row, 8 px from its edge, on load and after each change, without a scroll of the page.
- What was typed is still there after a look at another tab.
- Two forms: Enter saves. A wrong value marks its field with the sentence of the message, and the focus goes to the first wrong field. «در حال ذخیره...» while it saves, also for the address.
- **Test:** Bun for the errors by field; e2e for tab, draft and Enter.

### Task 22.14: The search field

Rows 2-10, 5-6, 5-8. **Files:** `modules/search/live-search-bar.comp.client.tsx`, `modules/search/_suggestions.util.ts`.

- A search that waits longer than 300 ms shows a spinner of 18 px in the place of the magnifier.
- A failed search says «جستجو انجام نشد. دوباره تلاش کنید.» in the box of the results. The next key and Enter work as before.
- Long words stand clear of the button and the magnifier: 44 px and 16 px are really applied.
- **Test:** Bun for the states; e2e for the padding.

### Task 22.15: Magazine filter, contact form, footer links

Rows 1-7, 5-5, 5-9, 5-11. **Files:** `modules/articles/list.feature.client.ts` and its look, `modules/inquiries/contact-form.comp.client.tsx` with its feature, `modules/site-chrome/footer.comp.server.tsx`.

- Magazine: while it waits the grid has `aria-busy` and `opacity: 0.6`, as the listing. A failure says so in the place of the list, with «تلاش دوباره».
- Contact: a missing field is marked and has the focus, clear of the bar. The button has `isPending` and keeps the focus.
- A footer link that waits longer than 100 ms has `opacity: 0.6`, by `useLinkStatus`.
- **Test:** Bun for the two features; e2e for the footer link with a held answer.

### Task 22.16: Wishlist and addresses

Rows 4-4, 4-13, 4-14, 4-15, 4-17. **Files:** `modules/account/wishlist.feature.client.ts`, `shared/lib/wishlist.hook.client.ts`, `modules/account/_overview-tab.comp.client.tsx`.

- On the wishlist tab every heart is full from the first picture on, and a press in that time removes.
- A removed product leaves at once and comes back when the shop refuses. The focus goes to the next heart.
- The cards of the addresses stand 12 px below their heading. After a deleted address the focus is on the next card, or on «افزودن آدرس جدید».
- **Test:** Bun for the press before the answer and for the refused removal.

### Task 22.17: Focus rings and small targets

Rows 1-11, 1-17, 4-16, 5-13. **Files:** those of the rows, one class in each.

- The hero, the tiles, photo and title of a card, the chips and the questions show the ring of the shop (`:focus-visible` of `globals.css`): take out what hides it.
- Chips, «مشاهده همه», close button of a sheet, stars and «remove photo» have a target of 44 px for a coarse pointer, by a pseudo-element where the look would change.
- A sheet closed by a finger leaves no ring on its opener. Find the cause first. When it is the rule of the browser for a returned focus, stop at the reason.
- **Test:** e2e: Tab over the home page, each stop has a ring; boxes of the targets.

### Task 22.18: The long tasks of the listing

Rows 2-2, 2-6. **Files:** at most three, after the measurement.

- First profile with a build that names components: what renders in the long task of `/shop` for a member, and in the press on «فیلترها». No repair before the cause has a number.
- Goal: no task of a member on `/shop` is longer than that of a guest by more than 100 ms, and «فیلترها» answers within 100 ms (slowed processor, nothing else running).
- **Test:** a count of renders in Bun, or the numbers of `measure` before and after.

### Task 22.19: What the reviews left

The minors that the ledger of the plan kept for this task, each with a test, in the order of their weight: news of another tab while an answer travels (wishlist), the product sheet with a failed second read, `ensureDetail` overtaken by a second read, the unused parameter of `shelfOf`, the recipe in `STOREFRONT-FEATURES.md`, the two tests that fail now and then in `navigation.e2e.ts`, and the button that `measure pages` presses.
