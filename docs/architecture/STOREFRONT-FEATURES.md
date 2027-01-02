# Storefront: features and look

A shop gets its own look, from nothing if it must, and keeps every feature. So the two stand in different files of `apps/web`, and the role in the file name says which is which. ESLint refuses an import that crosses the line.

## The line

| Side | Files | For a new look |
| --- | --- | --- |
| **Look** | `.page`, `.layout`, `.skeleton`, `.comp`, `.hook`, `*-look.constants.ts`, `shared/ui`, `globals.css`; the markup and classes in a `*.page.server` or `*.layout.server` | Rewrite, split or delete them, except the parts of [the next list](#parts-of-the-look-files-that-stay) |
| **Functionality** | `.feature`, `.service`, `.adapter`, `.schema`, `.util`, `.constants`, `.types`, `.provider`, all of `shared/lib` | Import them, change nothing |
| **Wiring** | `src/app`; the reads and conditions of a `*.page.server` or `*.layout.server` and what they pass on; the two providers named in `wiringFiles` of `apps/web/eslint.config.js` | Keep what they read, and give it to the new pages |

**A new look edits no functionality. New behaviour goes into the functionality first, with its test; then the look calls it.** A change of the look that seems to need a change of a feature means that the feature gives too little: add the value or the command to the feature, with its test, and use it.

A `.util` that only measures or places a part of the present look belongs to the look and may go with it: the drag of the slides on the home page (`landing/_hero-drag.util.ts`).

### Parts of the look files that stay

They draw nothing, or carry behaviour that every look needs. Keep them mounted where they are:

- `catalog/_product-view`, `checkout/_purchase-event`, `site-chrome/_analytics-script`: what the shop counts. `carts/seed`: the cart that the server read. `landing/_preview-bridge`: the preview in the panel.
- In `shared/ui`: `overlay.provider` (the back button closes what is open), `late-part` (a part that loads late, with its second try and its log), `fresh-visit`, `pathname-boundary`, `json-ld-script`, `route-error`.

`.feature.client.ts` is the door from the look to the functionality: a hook for one thing that a visitor does, such as `useOrderDetail`.

- It is a `.ts` file, so it holds no JSX. It knows no component, icon, class or type of the look.
- It is found by the name of the page or part that it serves: `detail.feature.client.ts` for `detail.page.client.tsx`.
- `_<what>.feature.client.ts` is a part of a feature of the same module.
- `modules/<name>/features.ts` is the door for the features that another module uses, such as `useCart`.
- `.hook` belongs to the look: the focus, a shortcut, an open panel, the colour of the browser bar.
- Class names and drawings that two files of the look share stand in `_<what>-look.constants.ts`.

## What a feature gives

Data to show, and commands to call. It never says how anything is shown.

```ts
const { can, cancel, isPending, notice, order, pay } = useOrderDetail(initial);
```

| Belongs to the feature | Belongs to the look |
| --- | --- |
| Calls, retries, idempotency keys, optimistic changes, races | Which dialog, sheet or tab is open |
| Values of a form, its checks, the errors of its fields | Where the focus goes: `submitWithFocus`, `useStepFocus`, `useReturnedFocus` |
| What may be done now: `can.cancel`, `isPending` | Hidden, disabled or explained |
| `Notice`: the text and the tone of a message about an action | Where and how it appears: `StatusMessage`, `StatusRegion` |
| Texts that say what happened or what is wrong | Titles, labels, buttons, empty states |
| Where the visitor goes after an action, events for analytics | Links that are always there |

A command that the look must react to returns whether it was done: `if (await cancel.run()) setOpen(false)`.

## Recipes

**A new look for a page.** Open its `*.page.server` or `*-route.page.server` for what it is given, and its `.feature.client.ts` for what it can do; the types say the rest. Before you delete a `.comp` or `.page`, note the `.util` and `.constants` that it imports, because the new one needs them too, and read its test: a promise there that is not about the look goes into the test of the new one. Write the new `.page` and `.comp` files. Keep every value and command of the feature reachable; an unused one is a lost feature. The rules of rendering and speed stay: [STOREFRONT-PERFORMANCE.md](STOREFRONT-PERFORMANCE.md).

**A new feature.**

1. Write the test against the hook in `<what>.feature.client.test.ts` with `runFeature` of `apps/web/test/run-feature.tsx`: it runs the hook in a browser without a page, answers the API by method and path, and tells of every call, change of address and question to sign in. `keptPage` hides the page and shows it again, as Next.js does with back and forward: a wait that outlives its page must end there.
2. Write `<what>.feature.client.ts`. `modules/orders/card.feature.client.ts` is the example.
3. Write the look on top. When a rule needs a connection that nobody would miss, such as a control that rests during a request, draw the look in a test with `runLook` of `apps/web/test/run-look.tsx` and press it.

**A press that needs an account.** The feature opens the gate with `useAccountGate()` and goes on in `onSignedIn`; the look does nothing.

**A form.** The feature owns values, checks and `submit`; the look calls `submitWithFocus(form.current, submit)` in the submit event, so the first refused field takes the focus.

## Queries

A query stands in the functionality: in a `.feature`, or in `shared/lib` when several modules use it. The look gets data and
commands and knows no key. `apiQueries` of `@/shared/lib/client` gives the key and the options of every call of the API.
`shared/lib/wishlist.hook.client.ts` is the pattern for a personal list with a change, `modules/articles/list.feature.client.ts`
for a public read.

**A new query.**

1. **Public or personal.** A key that starts with `catalog` or `content` is public. Every other one is personal: a sign-in or a
   sign-out drops it. A public read under another name goes into `shared/lib/_public-query.util.ts`, with its test.
2. **Read.** Public: `useQuery`. Personal: `useVisitorQuery`, which asks nothing before hydration and for a guest without a
   cookie. Offer its `refetch` only with `isError`, because it asks also for a guest.
3. **Freshness.** Choose `staleTime`. No query reads again on focus or on a new connection, and none tries twice.
4. **Server data.** Write what the server read into the cache once, in an effect above the query (`start()` in
   `modules/account/delivery-address.feature.client.ts`). Never `initialData`: a page that Next.js keeps would put old data back.
5. **Change.** A `MutationObserver` on `shopQueryClient()`.
   - A personal change sends nothing for a guest without a cookie.
   - Take `const isSamePerson = rememberPerson()` when the change starts: a sign-in or a sign-out does not stop a change on its way.
   - `onMutate` cancels the reading of the key. `onSuccess` cancels it again, because a reading may have started meanwhile, then
     asks `isSamePerson()` right before it writes.
   - `onError` invalidates the key when `isSamePerson()`: the shop may have saved the change, and `onMutate` may have cancelled
     the first read.
   - Changes that must arrive in order share a `scope`; then `mutationFn` throws `UNAUTHORIZED` for another person.
   - A change that other tabs must hear calls `tellOtherTabs`, with its message in `tabMessages` (`shared/lib/tabs.service.ts`).
   - Offline it fails at once and is never sent later.
6. **Test** the feature with `runFeature`: the calls of a guest, and a sign-out while an answer is on its way.

Four traps:

- A page that Next.js keeps hidden has no observer. With `gcTime: 0`, or after five minutes by default, it loses what it shows
  there. Where that hurts, use `gcTime: Infinity`, as the invoice of an order does.
- `placeholderData: keepPreviousData` shows the answer of the last key, and it is gone when the new read fails. Where the list on
  the screen must stay, keep the last answer in a small state. That is for a public read; a personal one must also drop that
  state with `useSessionChange`.
- An amount that the customer pays never comes from the cache: the same choice can have another amount a moment later.
- The cart is not in the cache. Read it with `useCart()`.

## What a new look must connect

Some features need a place in the page, and nothing fails when it is missing:

- **Cart.** The cart is a page; nothing opens beside the page. `CartProvider` stands around every page, and the page of the cart puts `ServerCart` in, so the cart that the server read is there without a call.
- **A bar fixed to the bottom of the phone.** The bottom navigation holds the row of the cart. It hides on no page, and a page that needs room under it brings its own padding. `data-mobile-filter-bar` marks the filters of the listing for the browser tests and holds no room.
- **Quick view.** The link of a card keeps the address of the product and opens `quickViewOverlay(product)` only on a plain press. One sheet holds the waiting, the product and the refusals: a second sheet for the product would leave the screen and come in again. A card opens it with `useOpenOverlay`; `useOverlay` would render every card with each opening.
- **Press.** Every link and button shrinks while it is pressed ([design system](../design/DESIGN-SYSTEM.md#press-and-entrance)). A link in running text or in a list of words has `data-press="text"` and fades instead; a control that draws its own answer, or must not shrink, has `data-press="own"`.
- **A bar at the top of the screen** has `data-site-bar`. `showToast` follows it, and the message stands below it.
- **Skeletons.** The first block of a page and of its skeleton has `data-page-frame`; the browser tests compare the two.
- **Links that a feature handles** (checkout, member pages, filters). A press with Ctrl, Cmd, Shift, Alt or the middle button stays with the browser.
- **Listing.** `ResultsArrival` stands with the results, and the results show `pending`: they are `aria-busy`, their products or the empty message stand in `data-results-body` (what fades, and what decides whether the page goes up to new results), and the button of the filter sheet is `isPending`. The heading of the results has `data-focus-key="results"` and `tabIndex={-1}`, and each control that changes the list has a `data-focus-key` of its own, so the focus comes back after the results change.
- **Home page.** `modules/landing/_preview-guard.util.ts` lets the presses on the questions and on the slides through; keep the id `faq` with `button[aria-expanded]`, and `aria-roledescription="carousel"`, or the preview in the panel blocks them.
- **Member pages.** `<FreshVisit>` stays around every page with data of the visitor, and around the sign-in pages.
- **Review of an order.** The feature opens and closes the form (`onOpenChange`), because a sign-in and a sent review do it too. The sheet stays mounted, so the words are still there after a sign-in.
- **Return of goods.** `useOrderReturnForm` has `check()` beside `send()`: a missing item leads the focus to the group of items. The look follows `asksForItem` and `asksForQuantity` and never counts the items itself: after a conflict a single item can still wait to be chosen.
- **Account gate.** It passes `sentCodesRef` of `useAccountGateRequest` to the sign-in inside it. Without it a gate that is opened again cannot use the code that was already sent, and the shop refuses another one for a minute.
- **Requests that lock the page.** The feature refuses a change while a payment or a sign-in is on its way; `can.choose` and `canSwitch` tell the look, so that it shows it.
- **Focus during a request.** The pressed button gets `isPending`, not `isDisabled`: it takes no second press and keeps the focus. The block that holds fields, or a button that the answer can take away, gets the ref of `useReturnedFocus(isPending)`, or the next Tab starts at the top of the page. A row whose button goes away has `tabIndex={-1}` and a ref of its own, so the focus stays in the list.
- **Need of a sign-in.** A list gives `needsSignIn` beside its message, also when it still shows its items. The look offers the sign-in by that and never by the words of the message.
- **Inline sign-in.** `onRecognised` comes as soon as the visitor is a member, before the name is asked. From then on the look shows no way back to the question before.
- **An open question.** What the shop refuses stands in the dialog (`cancel.refusal` of an order, `error` of `ConfirmActionDialog`); a message on the page is hidden behind it. Call `cancel.start()` when the question opens.
- **Checkout.** With an empty cart and a `waitingOrderId` the look leads to the dashboard, not to the empty cart. `shipping.isPickup` takes the place of the address: the order needs none. `shipping.problem` says in one sentence why no method delivers to the address (none chosen, no point, too far): it stands in the place of the methods, while a pickup stays on offer. A pickup is never chosen for the customer. `notice` stays beside the button to pay, because it tells of a changed total or of an order that waits for its payment; every other message goes through `tell`. A new address comes back from the sheet through `address.take(saved)`.
- **City of an address.** `cityChoice` is the list of the cities that the shop delivers to, or null when no active method limits its cities. `writesCity` says whether the customer writes the name of the city. Show both when both apply.
- **Status of an order.** Take the words from `orderStatusLabel(status, isPickup)`: a pickup is «آماده تحویل» where a parcel is «ارسال‌شده».

## What keeps the line

- `apps/web/eslint.config.js`: `lookBoundary` and `featureBoundary`. A new name in `readyForTheLook` is a decision: it must be ready to show and call nothing by itself.
- `apps/web/test/features.test.ts`: no JSX in a feature, a test for each, no class name in a file of the functionality or in `shared/lib`, and no `import()` in the look that brings a call.
- `scripts/check-doctrine-names.mjs`: the role `feature` belongs to this repository alone. The role table of the skill `nexload-way` does not know it.

## The features

| Module | File | Hook | A visitor |
| --- | --- | --- | --- |
| `account` | `map-ahead.feature.client.ts` | `useMapAhead` | loads the map library after the page where the map is one press away |
| `account` | `address-form.feature.client.ts` | `useAddressForm` | fills in the title, the city and the address of one address; a point on the map fills what is not typed yet, and the form works without the map |
|  | `dashboard-tabs.feature.client.ts` | `useDashboardTabs` | opens a tab of the dashboard; a link opens a tab or one order, and a reload keeps it |
|  | `delivery-address.feature.client.ts` | `useDeliveryAddress` | sees and changes the delivery address from any page and in the dashboard, and deletes an address; a guest signs in first |
|  | `password-change.feature.client.ts` | `useAccountPasswordChange` | changes the password with the old one, or sets a first one with a code |
|  | `phone-change.feature.client.ts` | `useAccountPhoneChange` | changes the phone number with a password or a code, then a code to the new number |
|  | `profile.feature.client.ts` | `useAccountProfile` | saves the name and the email under one button; a new number opens its own sheet |
|  | `sign-out.feature.client.ts` | `useSignOut` | signs out from the menu or the dashboard, and hears of it when that failed |
|  | `wishlist.feature.client.ts` | `useAccountWishlist` | sees the wished products; a heart takes one off |
| `auth` | `account-gate.feature.client.ts` | `useAccountGateRequest` | signs in when an action needs an account, and that action then runs |
|  | `auth-flow.feature.client.ts` | `useAuthFlow` | signs in or signs up by SMS code or password, sets a new password for a forgotten one, and may choose one for a new account; the page and the modal share it |
|  | `auth-page.feature.client.ts` | `useAuthPage` | goes back to the page they came from after the sign-in; a member who opens the page is led on |
|  | `resend-timer.feature.client.ts` | `useResendTimer` | sees how long to wait before another code can be asked for |
|  | `web-otp.feature.client.ts` | `useWebOtp` | on Android Chrome, lets the browser put the code of the SMS into the field; it goes the way of a typed code, and other browsers notice nothing |
| `carts` | `cart.feature.client.ts` | `useCartPage` | changes the counts of the cart, takes a product out, sees what is saved and goes on to the checkout; the session is asked first, a guest signs in, and a question that failed counts as unknown, not as a guest |
|  | `bar.feature.client.ts` | `useCartBar` | sees the count and the sum of the cart beside every page except the cart and the checkout |
|  | `cart.provider.client.tsx` | `useCart` | has the cart on every page: adds, changes and removes products |
|  | `seed.feature.client.ts` | `useCartSeed` | sees the cart that the server sent with the cart page, without waiting for a call |
|  | `suggestions.feature.client.ts` | `useCartSuggestions` | sees products that go with the cart, never one that is in it; popular ones for an empty cart, none after a failure |
| `catalog` | `card-price.feature.client.ts` | `useCardPrice` | sees the price of a card change at the end of a sale while the page is open |
|  | `filters.feature.client.ts` | `useCatalogFilters` | narrows the list by words, category, brand, price, stock and sale; what is typed or dragged is applied when the visitor stops |
|  | `listing.feature.client.ts` | `useCatalogListing` | reads a list of products and changes its filters, order or page in place; presses in a row build on each other |
|  | `product-purchase.feature.client.ts` | `useProductPurchase` | chooses a model, sees what it costs now, and puts it into the cart or changes its count |
|  | `product-view.feature.client.ts` | `useProductView` | opens a product page, which counts one view |
|  | `quick-view.feature.client.ts` | `useQuickView` | looks at a product in a sheet over the list, with the price and stock of now; `useProductPurchase` sells it |
|  | `variant-buying.feature.client.ts` | `useVariantBuying` | puts one model into the cart, changes its count or takes it out, from a card or a product |
|  | `stock-alert.feature.client.ts` | `useStockAlert` | asks for a message when a sold-out model is back, or cancels it; a guest signs in first |
| `checkout` | `panel.feature.client.ts` | `useCheckoutPanel` | goes through the two steps (details, payment) with the session asked at each, gives a missing name, chooses an address or takes a new one, chooses the way of sending, writes a note, applies or takes off a discount code, sees the amounts and pays once; a reload finds what was filled in; after the way back from the gateway pays the same order, also when the cart is empty by then |
|  | `pay-again.feature.client.ts` | `usePayAgain` | pays the order of a failed payment again from the payment result page |
|  | `purchase-event.feature.client.ts` | `usePurchaseEvent` | has a paid order counted once in the statistics on the payment result page |
| `articles` | `list.feature.client.ts` | `useArticleList` | chooses a category, types a search and turns the pages of the articles without leaving the list |
| `inquiries` | `contact-form.feature.client.ts` | `useInquiryContactForm` | sends a message to the shop |
| `landing` | `shelves.feature.client.ts` | `useLandingShelves` | sees the products of one category at a time; the first shelf comes with the page, another is read when it is chosen |
|  | `countdown.feature.client.ts` | `useLandingCountdown` | sees the time until an offer ends, new every second; the stored page holds none |
|  | `offers.feature.client.ts` | `useLandingOffers` | sees only the timed offers that still run; each leaves at its end |
|  | `preview-bridge.feature.client.ts` | `useLandingPreviewBridge` | staff see the home page draft update after each save, and nothing in the preview can leave the page or change data |
| `orders` | `card.feature.client.ts` | `useOrderCard` | reads the invoice of an order when its card opens, pays or cancels the order, and pays again after the way back from the gateway |
|  | `panel.feature.client.ts` | `useOrdersPanel` | sees their orders, all or those of one filter, and opens and closes the cards |
|  | `payment-visit.feature.client.ts` | `usePaymentVisit` | leaves for the gateway and can pay again after the way back; for the order card and the checkout |
|  | `refund-destination.feature.client.ts` | `useOrderRefundDestination` | gives the bank account a pending refund should be paid to |
|  | `return-form.feature.client.ts` | `useOrderReturnForm` | fills in and sends one return request with photos |
|  | `returns.feature.client.ts` | `useOrderReturns` | opens a return request for an order, or reads why that is not possible |
| `reviews` | `order-review.feature.client.ts` | `useOrderReview` | rates an order and writes about it; a session that ended is renewed and the words stay |
|  | `shop-review.feature.client.ts` | `useShopReview` | rates the shop on the home page without an account; staff read it first |
| `search` | `field.feature.client.ts` | `useSearchField` | types a search, sees suggested products and opens all results |
| `site-chrome` | `account-link.feature.client.ts` | `useSiteChromeAccountLink` | follows a link to a member page; a guest signs in first and then lands there |
|  | `account.feature.client.ts` | `useSiteChromeAccount` | sees their own name in the header and menu, also after signing in or out on the same page |
|  | `analytics-script.feature.client.ts` | `useSiteChromeAnalyticsScript` | is counted in the shop's statistics without personal data; the preview is not counted |
|  | `bottom-navigation.feature.client.ts` | `useSiteChromeBottomNavigation` | sees on the phone where they are and how many pieces are in the cart |

Ready in `@/shared/lib/client`: `useWishlistHeart` (the heart of a product), `useCardPrices` (the price of a card at this moment), `useAccountGate` (asks a guest to sign in).
