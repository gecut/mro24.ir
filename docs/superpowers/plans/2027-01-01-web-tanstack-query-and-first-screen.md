# Web: Peyda, first screen and TanStack Query. Implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans or superpowers:subagent-driven-development, task by task. Steps use checkboxes (`- [ ]`). Load `tdd` before code and `verification-before-completion` before you call a task done.

**Goal:** `apps/web` runs on Peyda, its first screen is white down to the edge of the phone, and the data that the browser asks the API for lives in TanStack Query instead of hand-written stores.

**Architecture:** Three small visual tasks come first, each on its own. Then one `QueryClient` per browser window takes over the server data, one owner at a time; the public return shape of every feature hook stays, so the look does not change. Cart and checkout are spikes with a go or no-go: "stays as it is" is a valid result.

**Tech stack:** Next.js 16.5.3 (Cache Components, partial prefetching), React 19.3.1, oRPC 1.17.3, `@tanstack/react-query` 5.109.x, `@orpc/tanstack-query` 1.17.x, Bun tests, Playwright 1.63.

**Spec:** the request of the owner on 2027-01-01, in this file: this goal, the constraints and the decision of each task. There is no separate spec.

## Global constraints

- Read first: `AGENTS.md`, `apps/web/AGENTS.md`, `docs/architecture/STOREFRONT-FEATURES.md`, `docs/architecture/STOREFRONT-PERFORMANCE.md`. Skills: `nexload-way`, `orpc-guide`, `logger` (the API client), `ts-pattern`, `mobile-native` (tasks 2 and 3).
- Visual changes are tasks 1 to 3 and nothing else. The demo decides the rest of the look. Persian texts, pages, filters, API contracts, CMS and the cached server reads (`"use cache"` and tags) stay.
- Queries stand in functionality files (`.feature`, `.service`, `.hook` in `shared/lib`), never in `.page`, `.comp`, `.layout`, `.skeleton` or CSS.
- Outside TanStack Query: forms, open and closed parts, countdowns, the checkout draft, state in the address, data that only the server draws.
- A visitor without cookies causes no API call on load. `cart.get` without a cookie creates a guest.
- oRPC stays on 1.17.x. Version 2 is a migration of its own.
- Everything written into a file is English, apart from texts of the shop. No `console.*`.
- Work on `main`, as the owner asked, unless your session names another branch. One commit for each green task. **Do not push to `main` without the go-ahead of the owner:** the push publishes images and deploys.
- `e21c5a6` is a WIP commit with four `.enola/hooks.json` files. Ask the owner whether they stay before anything goes to `main`.
- The Peyda files never enter Git: this repository is public, and the licence allows no public copy.
- Report to the owner in short Persian. After each task say in one line how many tasks remain and about how many minutes.

## Review focus

1. **Late hydration.** A heart in a streamed part hydrates after the cache is full: the HTML says "not wished", the client says "wished". Expected: no hydration error, then the right heart (task 4).
2. **The person before.** A sign-in, a sign-out or another tab while an answer is on its way: that answer never shows (tasks 4 to 6).
3. **A press without a line.** TanStack Query pauses a mutation while offline and sends it later. Expected here: it fails at once and is never sent later (task 4).
4. **An aborted request.** Query passes an `AbortSignal`, and the API client logs every failed fetch. Expected: an abort writes no log line (task 4).
5. **A build without the font secret** still builds, with Vazirmatn and a visible warning (task 1).

## Before task 1

- [ ] `pnpm install --frozen-lockfile`, then `pnpm check-types`, `pnpm lint` and `bun test` in `apps/web`. Write down what is red already.
- [ ] Rig, state before: `pnpm --filter web rig prepare`, `rig build before`, `rig up before`, `pnpm --filter web measure --build=before --out=before`. About 15 minutes; run nothing beside it. Without PostgreSQL 18 the rig cannot start: say so and do not claim a measurement.

---

### Task 1: The whole storefront on Peyda

The code knows Peyda already (`next.config.ts`, `_peyda-font.constants.ts`). Only the files are missing, on this machine and in the image build. They stand in the private repository `gecut/demo.mro24.ir`, folder `public/fonts`, commit `409a1ca97f325ec743f9eecbead60271037dbc23`.

**Decision:** the files are fetched at build time and stay ignored by Git. Weights 400, 700, 800 and 900 as decided on 2026-12-31. The demo has nine, but `font-medium` and `font-semibold` stand in only 14 places here, and each file is preloaded.

**Trap, measured with turbo 2.11.13:** `turbo prune web --docker` respects `.gitignore` and drops the four files. Fetching them in the workflow alone still builds Vazirmatn, without an error.

**Files:**
- Modify: `apps/web/Dockerfile`, `.github/workflows/publish-containers.yml`, `turbo.json`, `apps/web/src/modules/site-chrome/global-error.page.client.tsx`
- Docs: `apps/web/src/styles/fonts/README.md`, `docs/operations/NEW-SHOP.md` §4, `docs/operations/LAUNCH-CHECKLIST.md`

- [ ] **Step 1: Local files.** Get read access to the demo (in a cloud session: `add_repo`), clone it outside this repository, copy the four files into `apps/web/src/styles/fonts/`. `git status --short` must not list them.
- [ ] **Step 2: Dockerfile.** After `COPY --from=prepare /app/out/full/ .` add the line below. The README is always there, so it also works without the font.

  ```dockerfile
  # turbo prune leaves out what Git ignores, and the licensed font is ignored.
  COPY apps/web/src/styles/fonts/ ./apps/web/src/styles/fonts/
  ```
- [ ] **Step 3: Cache key.** Add `"src/styles/fonts/*.woff2"` to `tasks.build.inputs` in `turbo.json`; otherwise Turbo can answer with a build in the other font. Proof: `pnpm exec turbo run build --filter web --dry=json` gives the `web#build` task another `hash` with and without the files.
- [ ] **Step 4: Workflow.** In `build-and-publish`, job `env`: `HAS_SHOP_FONT_TOKEN: ${{ secrets.SHOP_FONT_TOKEN != '' }}`. After the checkout, for `matrix.service == 'web'` only:
  - with the token: `actions/checkout@v5` of `gecut/demo.mro24.ir` at the commit above, `token: ${{ secrets.SHOP_FONT_TOKEN }}`, `path: .shop-font`, `sparse-checkout: public/fonts`, `persist-credentials: false`. Then copy the four files by name and delete `.shop-font`. A missing file fails the job.
  - without it (a fork, or the secret is not set yet): `::warning::SHOP_FONT_TOKEN is not set: the web image is built with Vazirmatn.`
- [ ] **Step 5: Error page.** `global-error.page.client.tsx` draws its own `<html>` and has no font variable, so it falls back to Tahoma. Import `shopFont` from `@shop-font` and add `shopFont.variable` to its class.
- [ ] **Step 6: Check.** `pnpm --filter web build` with the files, then open `/`: `document.fonts` holds the family of `shopFont` in four weights, four `.woff2` files are preloaded, and no Vazirmatn file is loaded. Compare `/`, `/shop` and a product with the demo at 390 and 1280 px: no cut text, no new line break in buttons, prices and the bottom bar. Build once without the files: still green. Where Docker is available, build the image and look for Peyda in `.next/static/media`.
- [ ] **Step 7: Docs and commit.** The three documents name the secret and the fetch. `feat(web): build the storefront with the Peyda font`.

**Owner:** create a fine-grained token with read access to the contents of `gecut/demo.mro24.ir` only, and save it as the repository secret `SHOP_FONT_TOKEN`. Until then a published image keeps Vazirmatn.

---

### Task 2: The first screen is white

**Decision:** the header and `<main>` together are never shorter than the large viewport (`lvh`). Not `svh`: the new Safari shows the page below its own bar, so the footer would still be seen there. Not `dvh`: it moves the footer while the visitor scrolls. No wrapper around header and `<main>`: the sticky header would leave the screen with the wrapper.

**Files:**
- Modify: `apps/web/src/modules/site-chrome/storefront.layout.server.tsx`
- Test: create `apps/web/e2e/first-screen.e2e.ts`

- [ ] **Step 1: Failing test**, with `phone` from `_storefront`, for `/`, `/shop`, `/blogs`, `/contact`, `/terms` and `/shop/no-such-product`, at 390×844 and 430×932:

  ```ts
  const footerTop = await page.locator("footer").evaluate((footer) => footer.getBoundingClientRect().top);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(footerTop, address).toBeGreaterThanOrEqual(await page.evaluate(() => window.innerHeight));
  ```

  And once: on `/shop` after a scroll of 600 px the row with the search stays at `top: 0`.
- [ ] **Step 2: Run it** on the rig build `testing`: `pnpm --filter web e2e first-screen`. At least one short page fails. If none does, add a shorter page before you go on.
- [ ] **Step 3: Implement.** On `<main>`: `min-h-[calc(100lvh-9rem)] md:min-h-[calc(100lvh-4.5rem)]`. The two numbers are the height of the header on a phone (72 + 72 px) and from `md` (about 70 px); measure them once and correct them if they differ. The `mt-20` of the footer is the reserve. Say in a comment where the numbers come from.
- [ ] **Step 4: Check.** The test is green. The empty `/cart`, which has no footer, got no scrolling of its own. `e2e/weight.e2e.ts` keeps its layout shift below 0.02.
- [ ] **Step 5: Commit.** `fix(web): keep the footer below the first screen`

---

### Task 3: The page shows below the bar of the new Safari

**What is known:** Safari 26 ignores `theme-color` and gives its bar a solid colour when a `fixed` or `sticky` element with a background covers the last pixels of the screen, is about 90 % as wide and is higher than 10 px. Without one the page shows through. `pointer-events: none` does not help. Source: [safari-color-tinting](https://github.com/andesco/safari-color-tinting), which reads the WebKit code, not Apple; a [fix in another project](https://github.com/hiddify/hiddifypanel/pull/319) saw the same on an iPhone. The white strip in `_bottom-navigation.comp.client.tsx` is exactly such an element.

**Decision:** remove the strip and keep the place of the black bar, `1rem` above the safe area. This leaves the demo on purpose, as the owner asked: on every phone the page is now seen in the gap under the black bar. Name it in the report as an exception.

**Files:**
- Modify: `apps/web/src/modules/site-chrome/_bottom-navigation.comp.client.tsx`
- Test: `apps/web/e2e/first-screen.e2e.ts`

- [ ] **Step 1: Failing test** at 390×844: of all elements of the page that are `fixed` or `sticky`, have a background that is not transparent and are at least 80 % as wide as the screen, none reaches `innerHeight - 4` while no sheet is open. And `nav[aria-label="ناوبری پایین موبایل"]` ends 16 px above the edge, because the safe area is 0 there.
- [ ] **Step 2: Run it.** The strip fails it.
- [ ] **Step 3: Implement.** Delete the strip and its comment. Keep `viewportFit: "cover"` and `bottom-[calc(1rem+env(safe-area-inset-bottom,0px))]`. Say in a comment on the `nav` that nothing `fixed` may reach the bottom edge, and why.
- [ ] **Step 4: Check.** Test green. At the end of `/` the last line of the footer can be read above the black bar. On `/cart` and `/checkout` the last button is free: they have `pb-28`.
- [ ] **Step 5: Commit.** `feat(web): let the page show below the bar of Safari`
- [ ] **Step 6: Real iPhone (owner).** Chromium proves nothing about Safari. Ask for these five looks on iOS 26 or newer and write the answers into this file:
  1. `/` at scroll 0: white below the bar of Safari, no footer.
  2. Scrolled: the page is seen through the bar.
  3. The black bar stands completely above the bar of Safari, with the bar large and small.
  4. A sheet opens and closes: the bar of Safari takes no colour that stays.
  5. Installed on the home screen: the black bar is clear of the home indicator.

  If 3 or 4 fails, come back with a screenshot before you change more. Do not guess at an offset, and do not read the user agent.

---

### Task 4: Foundation, and the signed-in person

**Files:**
- Create in `apps/web/src/shared/lib`: `query-client.service.client.ts`, `api-queries.adapter.client.ts`, `visitor-query.hook.client.ts`, `_public-query.util.ts`, `_query-policy.constants.ts`, each with behaviour also with a test
- Modify: `apps/web/package.json`, `site-chrome/storefront.provider.client.tsx`, `shared/lib/api.adapter.client.ts`, `shared/lib/current-user.service.client.ts`, `site-chrome/account.feature.client.ts`, `auth/auth-page.feature.client.ts`, `shared/lib/client.ts`, `test/run-feature.tsx`

**Interfaces that later tasks use:**

```ts
/** One client for each browser window, a new one for each render on the server. */
export function shopQueryClient(): QueryClient;
/** The typed options and keys of every call: `apiQueries.wishlist.list.queryKey({ input: {} })`. */
export const apiQueries = createTanstackQueryUtils(browserApi);
/** `useQuery` for data of the visitor: no data and no call before hydration, and none for a known guest. */
export function useVisitorQuery(options): UseQueryResult;
/** Anything that is not `catalog` or `content` belongs to a person. */
export function isPublicQueryKey(key: QueryKey): boolean;
```

**Decisions:**
- The browser client hangs on `window` through a `WeakMap<Window, QueryClient>`: code outside React reaches it, and each `runFeature`, which opens a window of its own, gets a fresh one. Nothing of a visitor is ever stored on the server.
- Defaults for queries: `retry: false`, `networkMode: "always"`, `refetchOnWindowFocus: false`, `refetchOnReconnect: false`, `gcTime: 5 * 60_000`. For mutations: `retry: false`, `networkMode: "always"`. That is how the shop behaves today. What differs stands as a named row in `_query-policy.constants.ts`.
- On `signedInEvent` and `signedOutEvent` the client of that window cancels every query that is not public, then resets those that are looked at and removes the others. `tabs.service` and `session-change` stay the only transport between tabs. Register this when the client is made, so it runs before the listeners of the features.
- `fetchCurrentUser()` stays a function that asks every time and shares a call on its way: `fetchQuery` with `staleTime: 0`. **Checked with 5.109.0:** `cancelQueries` makes a waiting `fetchQuery` reject with `CancelledError`. Catch that one error and ask again, or `checkSession` says `unknown` after every sign-in.
- `dehydrate()`, and `initialData` without `initialDataUpdatedAt`, read `Date.now()`: on a stored page that is a build error. Use neither there.

- [ ] **Step 1: Packages and skill.** Move `@tanstack/react-query` (to `^5.109.0`) and `@orpc/tanstack-query` from `devDependencies` to `dependencies`. From the root run `npx -y skills@1.5.0 add DeckardGer/tanstack-agent-skills --skill tanstack-query-best-practices --agent claude-code universal --copy -y`. Newer versions of this CLI rewrite the whole `skills-lock.json`: the diff must be one entry. Read the skill before you commit it, and add its row to `AGENTS.md` §2 and to the registry in `apps/web/AGENTS.md`, with this note: for server rendering the Next.js guide in `node_modules/next/dist/docs` wins, because the skill knows no Cache Components.
- [ ] **Step 2: Failing tests**, by name:
  - `each browser window has a client of its own, and the server keeps none`
  - `a sign-out drops what belongs to a person, also an answer on its way, and keeps the catalog`
  - `a part that hydrates late draws what the server drew, then the data` (`hydrateRoot` with a full cache, no `onRecoverableError`)
  - `a known guest causes no call`
  - `a change without a line fails at once and is not sent later`
  - `an aborted request writes no log line, and a lost connection still does`
  - `a question about the person that a sign-in interrupts is asked again`
- [ ] **Step 3: Implement** the files above. In `api.adapter.client.ts` an abort is rethrown before the log when `request.signal.aborted`. Mount `QueryClientProvider` as the outermost provider in `StorefrontProviders`, and add it to `runFeature`. `/auth` has no `StorefrontProviders`: when a hook there needs the provider, give it to its layout, otherwise only use `fetchCurrentUser`.
- [ ] **Step 4: Move the person.** `useSiteChromeAccount` becomes `useVisitorQuery` on `auth.me` with `isMember = data !== undefined`; its listeners and `revision` go. `useAuthPage` keeps its one question at the start.
- [ ] **Step 5: Measure the weight.** `pnpm --filter web rig build testing`, `rig up testing`, `e2e weight`. Expected about +11 KB (measured alone: 11.0 KB Brotli for the core, 14.2 KB with hydration and the oRPC utilities). Raise a budget only by what you measured, at most 15 KB, with the reason in the commit. More than 15 KB: stop, find the import, and ask the owner.
- [ ] **Step 6: Check and commit.** All checks of "After every task", and `e2e tabs`. `feat(web): keep the signed-in person in TanStack Query`

---

### Task 5: Wishlist and stock alerts

**Files:** `shared/lib/wishlist.hook.client.ts`, `catalog/stock-alert.feature.client.ts`; delete `shared/lib/_wishlist-store.service.ts` and `catalog/_stock-alert-store.service.ts` with their tests in the commit that replaces them.

**Keep:** `changeWishlist(productId, wished): Promise<"added" | "removed" | "signed-out">`, `useWishlist(productId): boolean`, `useWishedProducts(): null | ReadonlySet<…>`, and the return shape of `useStockAlert`.

**Decisions:**
- The query reads the person first, then the list, as now. A heart uses `select`, so a change redraws only its own heart.
- `changeWishlist` is called outside React: use a `MutationObserver` on `shopQueryClient()`. `scope: { id: "wishlist" }` runs presses one after the other, and a failed one does not hold the next (checked with 5.109.0).
- Before a change: `cancelQueries`. After it: `setQueryData` with the whole list that the shop answered, then `tellOtherTabs("wishlist")`. After a failure: invalidate. No optimistic value: there is none today.
- A list that cannot be read again leaves the hearts as they are. `not-offered` and `failed` of the stock alert stay different answers.
- A message of another tab invalidates with `refetchType: "none"` while the page is hidden; `onPageShown` reads it.

- [ ] **Step 1:** Write the 13 cases of `_wishlist-store.service.test.ts` again as `wishlist.hook.client.test.ts` with `runFeature`, under the same names. They must pass **before** you change the code. The seven tests of `stock-alert.feature.client.test.ts` stay as they are.
- [ ] **Step 2:** Replace the wishlist store, run the tests and `e2e tabs`, commit: `refactor(web): keep the wishlist in TanStack Query`.
- [ ] **Step 3:** Do the same for the stock alerts: `refactor(web): keep the stock alerts in TanStack Query`.

---

### Task 6: Addresses and orders, with hydration on `/profile`

**Files:** `account/delivery-address.feature.client.ts`, `account/_address-store.service.client.ts` (delete), `orders/card.feature.client.ts`, `orders/returns.feature.client.ts`, `orders/_return-submit.feature.client.ts`, `checkout/purchase-event.feature.client.ts`, `account/dashboard-route.page.server.tsx`.

**Decisions:**
- Addresses: optimistic, as today. `onMutate` cancels and writes, `onError` writes the list of before only when nobody wrote after it. `take(saved)` is `setQueryData`.
- Order detail: key `apiQueries.orders.detail` with the order id, `staleTime: 0`, `enabled` while the card is open. `onChanged` is called for each new answer. A payment and a cancellation invalidate that order. They never retry, and the payment key stays one per card.
- `returns.options` is asked again on every opening: a return may have become impossible.
- **Hydration, go or no-go.** `/profile` reads the addresses on the server and hands them on as `initial`. Try `HydrationBoundary` below `requireSession` and inside `FreshVisit`; `dehydrate()` is allowed there, because the page is drawn for each request. The dashboard must draw the addresses in its HTML, and `useVisitorQuery` hides data until hydration: give the dashboard a plain `useQuery` and leave the header on `useVisitorQuery`. Keep it only when all of this holds: `initial` of `useDeliveryAddress` is gone, the header and the dashboard share one list without an API call on load, the next member never sees it (`e2e tabs`), and no public page got heavier. Otherwise keep `initial` and write it into the cache when the page opens. Nothing is hydrated on a stored public page: its HTML and its tags do that job.

- [ ] **Step 1:** Add the failing tests `two refused changes in a row bring back the last list the shop knew` and `an order that is opened again is read again`. The seven address tests stay.
- [ ] **Step 2:** Move the addresses, run the tests, commit.
- [ ] **Step 3:** Move the order detail and the return options, run the tests, commit.
- [ ] **Step 4:** Try the hydration, write the numbers and the decision into this file, commit or take it back.

---

### Task 7: Public reads

**Files:** `search/_suggestions.feature.client.ts` and `_suggestions.util.ts`, `articles/list.feature.client.ts`, `landing/shelves.feature.client.ts`, `catalog/quick-view.feature.client.ts`, `carts/suggestions.feature.client.ts`.

| Read | `staleTime` | What must stay |
| --- | --- | --- |
| Search suggestions | 5 min (`SUGGESTION_LIFETIME_MS`) | 180 ms pause, "loading" after 300 ms, the old list stays meanwhile, `SuggestionState` |
| Articles | 5 min | 250 ms only for typing, the last list stays (`placeholderData: keepPreviousData`), a failure is told once |
| Shelves | 5 min | the first shelf comes with the page, a failed one is asked again with the next press |
| Quick view | 0 | the price of now on each opening, `gone` is not `failed`, a closing sheet keeps its product |
| Cart suggestions | 5 min | a new question only when the products change, a failure is silent |

- [ ] **Step 1:** One commit for each row: run its tests, move the read, run them again. Use `signal` where a newer question makes the old one useless (search, articles). Delete `createSuggestionCache` and its two tests, and the `Map`, `asked` and `lastRead` of the others.
- [ ] **Step 2:** New test for the quick view: `a product that is opened again shows the new price, never the old one first`.
- [ ] **Step 3:** Prefetch only on intent (`prefetchQuery` on `pointerdown` of a product card), and only when `measure navigation` shows a gain outside the spread. Otherwise leave it out and write that down.

---

### Task 8: Spikes: cart, then checkout preview

Each in a worktree of its own, at most half a day. The cart works, and a mistake here costs money.

**Cart.** Candidates: `carts/_loader.service.ts`, `_sync.service.ts`, `_server-sync.feature.client.ts` and the server part of `_state.service.ts`. Facts to respect: the queue drops a waiting quantity when a newer one comes, and a mutation `scope` does not, it sends all of them. So `_sync.service.ts` probably stays and only the read moves.

**Checkout.** Candidate: the reads of `checkout/panel.feature.client.ts`. An order is made for the amounts that the customer saw: never show an amount from the cache as if it were new, and never read again in the background while a payment is on its way.

**Go** only when all of this holds; otherwise throw the worktree away and write the reason into this file:
- every test of the module passes without a changed expectation, and `e2e tabs` and `e2e navigation` are green;
- the files that were touched lose at least a quarter of their lines without tests (the cart files have 631 today);
- no extra API call for an add, a change of quantity or an opened checkout (`callsOf("browserToApi")`);
- the weight budgets hold.

- [ ] **Step 1:** Cart spike, decision, commit or note.
- [ ] **Step 2:** Checkout spike, decision, commit or note.

---

### Task 9: Clean up, document, prove

- [ ] **Step 1:** Delete what nobody reads any more (`singleFlight`, `_latest-request.util.ts`, listeners). One owner for each kind of data.
- [ ] **Step 2:** `STOREFRONT-PERFORMANCE.md`, "State of the visitor": the sentence "There is no state library", the table and rules 1 to 6 say what is true now. `STOREFRONT-FEATURES.md`: where a query stands, and a recipe for a new one. `LAUNCH-CHECKLIST.md`: the five looks on an iPhone.
- [ ] **Step 3:** `rig build after`, `measure --build=after --out=after`, `report.mjs` against `before`. Peyda loads four files where Vazirmatn loaded one, so look at the largest paint of a phone by itself. Slower in two runs: report the numbers and ask the owner; do not drop a weight by yourself.
- [ ] **Step 4:** Full `e2e`, all checks, and a review by a fresh agent of the whole range with "Review focus" in hand.
- [ ] **Step 5:** Report: what moved, what stayed and why, the weight before and after, the exception of task 3, and what waits for the owner: the secret, the iPhone, the push.

## After every task

```bash
(cd apps/web && bun test)
pnpm check-types && pnpm lint && pnpm check-workspace-boundaries && pnpm check-cycles && pnpm check-doctrine-names && pnpm check-design-tokens
pnpm --filter web build
```

Browser tests run on the rig build `testing`: after tasks 2 to 6, after a "go" in task 8, and at the end.

## Open for the owner

| What | Without it |
| --- | --- |
| Secret `SHOP_FONT_TOKEN` | published images keep Vazirmatn |
| Five looks on an iPhone with iOS 26 or newer | task 3 is built, not proven |
| Go-ahead for the push to `main` | nothing is published |
