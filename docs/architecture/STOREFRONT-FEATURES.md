# Storefront: features and look

A shop gets its own look, from nothing if it must, and keeps every feature. So the two stand in different files of `apps/web`, and the role in the file name says which is which. ESLint refuses an import that crosses the line.

## The line

| Side | Files | For a new look |
| --- | --- | --- |
| **Look** | `.page`, `.layout`, `.skeleton`, `.comp`, `.hook`, `*-look.constants.ts`, `shared/ui`, `globals.css`; the markup and classes in a `*.page.server` or `*.layout.server` | Rewrite, split or delete them, except the parts of [the next list](#parts-of-the-look-files-that-stay) |
| **Functionality** | `.feature`, `.service`, `.adapter`, `.schema`, `.util`, `.constants`, `.types`, `.provider`, all of `shared/lib` | Import them, change nothing |
| **Wiring** | `src/app`; the reads and conditions of a `*.page.server` or `*.layout.server` and what they pass on; the two providers named in `wiringFiles` of `apps/web/eslint.config.js` | Keep what they read, and give it to the new pages |

**A new look edits no functionality. New behaviour goes into the functionality first, with its test; then the look calls it.** A change of the look that seems to need a change of a feature means that the feature gives too little: add the value or the command to the feature, with its test, and use it.

A `.util` that only measures or places a part of the present look belongs to the look and may go with it: the brand row of the home page (`landing/_brand-row.util.ts`), the panel and the sheet of the search.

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
2. Write `<what>.feature.client.ts`. `modules/orders/detail.feature.client.ts` is the example.
3. Write the look on top. When a rule needs a connection that nobody would miss, such as a control that rests during a request, draw the look in a test with `runLook` of `apps/web/test/run-look.tsx` and press it.

**A press that needs an account.** The feature opens the gate with `useAccountGate()` and goes on in `onSignedIn`; the look does nothing.

**A form.** The feature owns values, checks and `submit`; the look calls `submitWithFocus(form.current, submit)` in the submit event, so the first refused field takes the focus.

## What a new look must connect

Some features need a place in the page, and nothing fails when it is missing:

- **Cart.** The part that shows the cart beside the page calls `useCartOpener(open)`. Without it `openCart` and `addItem` open nothing. The cart button of the header spreads `cartFocusReturnProps("trigger")`, and the control that takes the place of the add button spreads `cartFocusReturnProps("replacement")`; without them the focus is lost when the cart closes.
- **A bar fixed to the bottom of the phone.** The bottom navigation has `data-bottom-navigation`, its row of the cart `data-cart-bar`, and the purchase bar of the cart page `data-mobile-purchase-bar`. `globals.css` reads them for `--bottom-bar-height`, keeps room under the footer and moves the contact button. `data-mobile-filter-bar` marks the filters of the listing for the browser tests and holds no room.
- **Quick view.** The link of a card keeps the address of the product and opens `quickViewOverlay(product)` only on a plain press.
- **Skeletons.** The first block of a page and of its skeleton has `data-page-frame`; the browser tests compare the two.
- **Search.** The look calls `chooseSuggestion()` before a suggestion is followed, and `recent.read()` when the search opens.
- **Links that a feature handles** (checkout, member pages, filters). A press with Ctrl, Cmd, Shift, Alt or the middle button stays with the browser.
- **Listing.** `ResultsArrival` stands with the results. The heading of the results has `data-focus-key="results"` and `tabIndex={-1}`, and each control that changes the list has a `data-focus-key` of its own, so the focus comes back after the results change. The search field takes `identity` of `useCatalogStatus` as its `key`.
- **Questions of the home page.** `modules/landing/_preview-guard.util.ts` lets the presses through that match `#faq`; keep that id, and open the answers with `button[aria-expanded]` or `role="radio"`, or the preview in the panel blocks them.
- **Member pages.** `<FreshVisit>` stays around every page with data of the visitor, and around the sign-in pages.
- **Reviews.** The feature opens and closes the form (`form.isOpen`), because a sign-in and a sent review do it too.
- **Return of goods.** `useOrderReturnForm` has `check()` beside `send()`: a missing item leads the focus to the group of items. The look follows `asksForItem` and `asksForQuantity` and never counts the items itself: after a conflict a single item can still wait to be chosen.
- **Account gate.** It passes `sentCodesRef` of `useAccountGateRequest` to the sign-in inside it. Without it a gate that is opened again cannot use the code that was already sent, and the shop refuses another one for a minute.
- **Requests that lock the page.** The feature refuses a change while a payment or a sign-in is on its way; `can.choose` and `canSwitch` tell the look, so that it shows it.
- **Focus during a request.** The pressed button gets `isPending`, not `isDisabled`: it takes no second press and keeps the focus. The block that holds fields, or a button that the answer can take away, gets the ref of `useReturnedFocus(isPending)`, or the next Tab starts at the top of the page. A row whose button goes away has `tabIndex={-1}` and a ref of its own, so the focus stays in the list.
- **Need of a sign-in.** A list gives `needsSignIn` beside its message, also when it still shows its items. The look offers the sign-in by that and never by the words of the message.
- **Inline sign-in.** `onRecognised` comes as soon as the visitor is a member, before the name is asked. From then on the look shows no way back to the question before.
- **An open question.** What the shop refuses stands in the dialog (`cancel.refusal` of an order, `error` of `ConfirmActionDialog`); a message on the page is hidden behind it. Call `cancel.start()` when the question opens.
- **Checkout.** With an empty cart and a `waitingOrderId` the look leads to that order, not to the shop. `shipping.isPickup` takes the place of the address: the order needs none. `shipping.isUnreachable` says that no method delivers to the chosen address: the look says so and leads to another one, while a pickup stays on offer. With `shipping.needsPoint` the reason is a missing point: the look asks for it and leads to the addresses. A pickup is never chosen for the customer.
- **City of an address.** `cityChoice` is the list of the cities that the shop delivers to, or null when no active method limits its cities. `writesCity` says whether the customer writes the name of the city. Show both when both apply.
- **Status of an order.** Take the words from `orderStatusLabel(status, isPickup)`: a pickup is «آماده تحویل» where a parcel is «ارسال‌شده».

## What keeps the line

- `apps/web/eslint.config.js`: `lookBoundary` and `featureBoundary`. A new name in `readyForTheLook` is a decision: it must be ready to show and call nothing by itself.
- `apps/web/test/features.test.ts`: no JSX in a feature, a test for each, no class name in a file of the functionality or in `shared/lib`, and no `import()` in the look that brings a call.
- `scripts/check-doctrine-names.mjs`: the role `feature` belongs to this repository alone. The role table of the skill `nexload-way` does not know it.

## The features

| Module | File | Hook | A visitor |
| --- | --- | --- | --- |
| `account` | `address-form.feature.client.ts` | `useAccountAddressForm` | fills in one address and gets an error at every wrong field; picks the city from the list of the shop when a shipping method limits its cities; a point on the map fills what is still empty, and the form works without it |
|  | `addresses.feature.client.ts` | `useAccountAddresses` | saves, deletes and picks the default of their addresses |
|  | `delivery-address.feature.client.ts` | `useDeliveryAddress` | sees and changes the delivery address from any page; a guest signs in first |
|  | `notifications.feature.client.ts` | `useAccountNotifications` | reads notifications page by page and marks one or all as read; a press during a request does nothing |
|  | `overview.feature.client.ts` | `useAccountOverview` | sees the account summary with the latest name and phone, and signs out |
|  | `password-change.feature.client.ts` | `useAccountPasswordChange` | changes the password, or sets a first one with a code |
|  | `phone-change.feature.client.ts` | `useAccountPhoneChange` | changes the phone number with a password or a code, then a code to the new number |
|  | `profile-name.feature.client.ts` | `useAccountProfileName` | changes their name |
|  | `security.feature.client.ts` | `useAccountSecurity` | sees what the last change of phone or password did; both changes share one code to the current number |
|  | `wishlist.feature.client.ts` | `useAccountWishlist` | sees the wished products and takes one off the list |
| `auth` | `account-gate.feature.client.ts` | `useAccountGateRequest` | signs in when an action needs an account, and that action then runs |
|  | `complete-profile-form.feature.client.ts` | `useCompleteProfileForm` | gives the missing name on its own page and goes back to where they came from |
|  | `inline-sign-in.feature.client.ts` | `useInlineSignIn` | signs in inside another flow without leaving the page, and gives a name if it is missing |
|  | `password-reset-form.feature.client.ts` | `usePasswordResetForm` | sets a new password with an SMS code, asks for another code, corrects the number, and is signed in |
|  | `resend-timer.feature.client.ts` | `useResendTimer` | sees how long to wait before another code can be asked for |
|  | `unified-auth-card.feature.client.ts` | `useUnifiedAuthCard` | signs in or signs up by SMS code or password and goes back to the page they came from |
| `carts` | `cart.feature.client.ts` | `useCartPage` | changes or empties the cart, applies, changes or takes off a discount code and goes on to the checkout; a guest signs in first |
|  | `bar.feature.client.ts` | `useCartBar` | sees the count and the sum of the cart beside every page except the cart and the checkout |
|  | `card-purchase.feature.client.ts` | `useCardPurchase` | adds a product with one model from its card, without the cart opening, and changes the count there |
|  | `cart.provider.client.tsx` | `useCart` | has the cart on every page: adds, changes, removes and clears products, and asks the look to show the cart |
|  | `checkout-link.feature.client.ts` | `useCartCheckoutLink` | goes from a product straight to the checkout when the cart is saved; a guest signs in first |
|  | `drawer.feature.client.ts` | `useCartDrawer` | changes the cart beside any page and goes to the checkout from there; a guest signs in first, and a failed question about the account counts as unknown, not as a guest |
|  | `seed.feature.client.ts` | `useCartSeed` | sees the cart that the server sent with the cart page, without waiting for a call |
|  | `suggestions.feature.client.ts` | `useCartSuggestions` | sees products that go with the cart, never one that is in it; a failure shows none |
| `catalog` | `_filter-draft.provider.client.tsx` | `useCatalogDraft` | collects filters in the phone sheet and applies them together |
|  | `filters.feature.client.ts` | `useCatalogFilters` | narrows the list with the filter panel; a dragged price is applied when the visitor stops |
|  | `listing.feature.client.ts` | `useCatalogData`, `useCatalogStatus`, `useCatalogCommands`, `useCatalogQuantity` | reads a list of products and changes its filters, order, page or price quantity; presses in a row build on each other |
|  | `price-range.feature.client.ts` | `useCatalogPriceRange` | sets a lowest and highest price by typing or with the slider |
|  | `product-purchase.feature.client.ts` | `useProductPurchase` | chooses a model and a count, sees what it costs now, puts it into the cart, changes the count or takes it out, and goes on to the checkout |
|  | `product-view.feature.client.ts` | `useProductView` | opens a product page, which counts one view |
|  | `quick-view.feature.client.ts` | `useQuickView` | looks at a product in a sheet over the list, with the price and stock of now; `useProductPurchase` sells it |
|  | `search.feature.client.ts` | `useCatalogSearch` | searches inside a category and clears the search |
|  | `stock-alert.feature.client.ts` | `useStockAlert` | asks for a message when a sold-out model is back, or cancels it; a guest signs in first |
| `checkout` | `panel.feature.client.ts` | `useCheckoutPanel` | chooses the address or adds one without leaving, and the way of sending, or takes the goods at the shop without an address, writes a note for the courier, applies, changes or takes off a discount code, sees the amounts and pays once; after the way back from the gateway pays the same order, also when the cart is empty by then |
|  | `purchase-event.feature.client.ts` | `usePurchaseEvent` | has a paid order counted once in the statistics on the payment result page |
| `inquiries` | `contact-form.feature.client.ts` | `useInquiryContactForm` | sends a message to the shop |
|  | `supplier-form.feature.client.ts` | `useInquirySupplierForm` | applies to work with the shop as a supplier |
| `landing` | `faq-hub.feature.client.ts` | `useLandingFaqHub` | filters the questions of the home page by topic |
|  | `countdown.feature.client.ts` | `useLandingCountdown` | sees the time until an offer ends, new every second; the stored page holds none |
|  | `hero-slider.feature.client.ts` | `useLandingHeroSlider` | sees the slides of the hero follow each other until they choose one, pause, or ask for less motion |
|  | `offers.feature.client.ts` | `useLandingOffers` | sees only the timed offers that still run; each leaves at its end |
|  | `preview-bridge.feature.client.ts` | `useLandingPreviewBridge` | staff see the home page draft update after each save, and nothing in the preview can leave the page or change data |
| `orders` | `detail.feature.client.ts` | `useOrderDetail` | pays or cancels an order, and pays again after the way back from the gateway |
|  | `list.feature.client.ts` | `useOrderList` | pages through their orders, all or those of one status |
|  | `payment-visit.feature.client.ts` | `usePaymentVisit` | leaves for the gateway and can pay again after the way back; for the order page and the checkout |
|  | `refund-destination.feature.client.ts` | `useOrderRefundDestination` | gives the bank account a pending refund should be paid to |
|  | `return-form.feature.client.ts` | `useOrderReturnForm` | fills in and sends one return request with photos |
|  | `returns.feature.client.ts` | `useOrderReturns` | sees whether goods of an order can go back, and opens a request |
| `reviews` | `product-reviews.feature.client.ts` | `useProductReviews` | reads more reviews of a product and writes one, also from a delivered order (`WriteReview`) |
| `search` | `field.feature.client.ts` | `useSearchField` | types a search, sees suggested products, opens all results, and picks or clears recent searches |
| `site-chrome` | `account-link.feature.client.ts` | `useSiteChromeAccountLink` | follows a link to a member page; a guest signs in first and then lands there |
|  | `account.feature.client.ts` | `useSiteChromeAccount` | sees their own name in the header and menu, also after signing in or out on the same page |
|  | `analytics-script.feature.client.ts` | `useSiteChromeAnalyticsScript` | is counted in the shop's statistics without personal data; the preview is not counted |
|  | `bottom-navigation.feature.client.ts` | `useSiteChromeBottomNavigation` | sees on the phone where they are and how many pieces are in the cart |

Ready in `@/shared/lib/client`: `useWishlistHeart` (the heart of a product), `useCardPrices` (the price of a card at this moment), `useAccountGate` (asks a guest to sign in).
