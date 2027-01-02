# Web: Peyda, first screen, smooth sheets, TanStack Query and a shop that feels right. Implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to run this plan task by task: a fresh agent builds each task, a fresh reviewer checks it. Steps use checkboxes (`- [ ]`). Run "Start" first. Load `tdd` before code and `verification-before-completion` before you call a task done.

**Goal:** `apps/web` runs on Peyda, its first screen is white down to the edge of the phone, sheets and drawers open without a jolt, the data that the browser asks the API for lives in TanStack Query, and at the end nothing is left that makes a visitor feel lag, wrong motion or a jump.

**Architecture:** Small visual tasks come first, each on its own, then the sheets. After that one `QueryClient` per browser window takes over the server data, one owner at a time; the public return shape of every feature hook stays, so the look does not change. Cart and checkout are spikes with a go or no-go. The last goal walks the finished shop, collects everything that feels bad and removes it.

**Tech stack:** Next.js 16.5.3 (Cache Components, partial prefetching), React 19.3.1, HeroUI 3.2.8 on React Aria, Tailwind CSS 4, oRPC 1.17.3, `@tanstack/react-query` 5.109.x, `@orpc/tanstack-query` 1.17.x, Bun tests, Playwright 1.63.

**Spec:** the requests of the owner on 2027-01-01, in this file: this goal, the constraints and the decision of each task. There is no separate spec.

## Start: a new branch and a draft pull request

Before any other work:

- [x] **Step 1: Branch.** `git fetch origin main`, then a new branch `feat/web-query-and-feel` from `origin/main`. When your session names its own branch, use that name. Do not branch from `main-ypeimd`: it carries `e21c5a6`, a WIP commit with four `.enola/hooks.json` files that does not belong here.
- [x] **Step 2: Plan file.** Put this plan at `docs/superpowers/plans/2027-01-01-web-tanstack-query-and-first-screen.md`, from the text you were given. Commit `docs(web): plan Peyda, smooth sheets and TanStack Query` and push with `git push -u origin <branch>`.
- [x] **Step 3: Draft pull request** against `main`: title `feat(web): Peyda, smooth sheets and TanStack Query`, the body lists the 24 tasks as checkboxes. Where `gh pr` is refused, as in a cloud session: `gh api repos/gecut/mro24.ir/pulls -f title=… -f head=<branch> -f base=main -f body=… -F draft=true`. Done when the pull request is open and says "Draft".

**Commit and push after every finished task.** Finished means: built, checks green, review passed. Then tick its boxes in this file, commit, push, tick it in the pull request. A step that says "commit" means commit **and push**. Never start the next task with unpushed work. When a check of the pull request turns red, repair it before you go on. The pull request stays a draft until task 24, and only the owner merges: the merge publishes images and deploys.

## Who does the work

**Every subagent runs on Sonnet 5.6 with effort medium:** builders, reviewers of a task, every round of repairs, and the final reviewer. Set it in each dispatch: `model: "sonnet"`, `effort: "medium"`. This rule of the owner replaces the part "Model Selection" of superpowers:subagent-driven-development, also its stronger model for the final review and for late repair rounds.

The tasks are cut for that model: one result, few files, the decisions made. So you, the controller, do this:

- One task, one agent. Give it the task, "Global constraints", "After every task" and the names that earlier tasks produced.
- Where a task says **Controller decides**, decide it yourself from the report, write the decision into this file, and send the next agent with it. An agent never chooses between ways.
- An agent that meets something this plan does not answer stops and reports it. It does not guess, widen its task or change a test to make it pass.
- When an agent is stuck twice, cut the task smaller or give it the missing fact. Do not change the model.
- Tasks run one after the other. They share files and one rig.

## Global constraints

- Read first: `AGENTS.md`, `apps/web/AGENTS.md`, `docs/architecture/STOREFRONT-FEATURES.md`, `docs/architecture/STOREFRONT-PERFORMANCE.md`, and for tasks 2 to 6 and 21 to 23 `docs/design/DESIGN-SKILLS.md` and `docs/design/DESIGN-SYSTEM.md`. Skills: `nexload-way`, `orpc-guide`, `logger` (the API client), `ts-pattern`, `mobile-native` (tasks 2 to 6).
- The demo decides the look. Tasks 1 to 6 and 22 may leave it only in what they name: font, first screen, place under the bar of Safari, motion, loading states and the answer to a press. Each difference from the demo goes into the report.
- Persian texts, pages, sections, filters, colours, API contracts, CMS and the cached server reads (`"use cache"` and tags) stay.
- Queries stand in functionality files (`.feature`, `.service`, `.hook` in `shared/lib`), never in `.page`, `.comp`, `.layout`, `.skeleton` or CSS.
- Outside TanStack Query: forms, open and closed parts, countdowns, the checkout draft, state in the address, data that only the server draws.
- A visitor without cookies causes no API call on load. `cart.get` without a cookie creates a guest.
- oRPC stays on 1.17.x. Version 2 is a migration of its own.
- Motion moves `transform` and `opacity` only, every motion diff passes `review-animations`, and `prefers-reduced-motion` stops movement. Price, product photo and the buy button never wait for an animation.
- Everything written into a file is English, apart from texts of the shop. No `console.*`.
- The Peyda files stand in this repository, as the owner decided. The build downloads no font.
- What waits for the owner (the looks on real phones) does not stop the work: write it into the pull request and go on.
- Report to the owner in short Persian. After each task say in one line how many tasks remain and about how many minutes.

## Review focus

1. **Late hydration.** A heart in a streamed part hydrates after the cache is full: the HTML says "not wished", the client says "wished". Expected: no hydration error, then the right heart (tasks 8 and 10).
2. **The person before.** A sign-in, a sign-out or another tab while an answer is on its way: that answer never shows (tasks 8 to 14).
3. **A press without a line.** TanStack Query pauses a mutation while offline and sends it later. Expected here: it fails at once and is never sent later (tasks 8 and 10).
4. **A sheet that is interrupted.** Closed while it still opens, or another sheet opened from it: the dim and the blur follow from where they are, and the second sheet has both (task 5).
5. **An aborted request.** Query passes an `AbortSignal`, and the API client logs every failed fetch. Expected: an abort writes no log line (task 8).

## Before task 1

- [x] `pnpm install --frozen-lockfile`, then `pnpm check-types`, `pnpm lint` and `bun test` in `apps/web`. Write down what is red already.
- [x] Rig, state before: `pnpm --filter web rig prepare`, `rig build before`, `rig up before`, `pnpm --filter web measure --build=before --out=before`. About 15 minutes; run nothing beside it. Without PostgreSQL 18 the rig cannot start: say so and do not claim a measurement.

---

### Task 1: The whole storefront on Peyda

The code knows Peyda already (`next.config.ts`, `_peyda-font.constants.ts`), but its files are missing, so the shop is built with Vazirmatn. They stand in the public repository `gecut/demo.mro24.ir`, folder `public/fonts`, commit `409a1ca97f325ec743f9eecbead60271037dbc23`.

**Decisions of this task:**
- Copy all nine files once and commit them in this repository. After that nothing needs the demo: no secret, no download in the build, no change of the Dockerfile or the workflow.
- The pages load four of the nine: 400, 700, 800 and 900. Each loaded weight is preloaded and slows the first paint. `font-medium` and `font-semibold` stand in only 14 places and are drawn with the nearest of the four.
- Peyda is the only font. The way back to Vazirmatn goes, so a build can never pick the wrong font in silence.

**Files:**
- Create: nine files `apps/web/src/styles/fonts/peyda-*.woff2`
- Modify: `.gitignore`, `apps/web/next.config.ts`, `apps/web/tsconfig.json`, `apps/web/src/modules/site-chrome/root.layout.server.tsx`, `_peyda-font.constants.ts` and `global-error.page.client.tsx` in the same folder
- Delete: `apps/web/src/modules/site-chrome/_free-font.constants.ts`
- Docs: `apps/web/src/styles/fonts/README.md`, `docs/operations/NEW-SHOP.md` §4, `docs/operations/LAUNCH-CHECKLIST.md`, `docs/design/DESIGN-SYSTEM.md`

- [x] **Step 1: Bring the fonts.** Remove the line `peyda-*.woff2` and its comment from `.gitignore`. Then from the root:

  ```bash
  for weight in thin extralight light regular medium semibold bold extrabold black; do
    curl --fail --location --retry 3 --output "apps/web/src/styles/fonts/peyda-$weight.woff2" \
      "https://raw.githubusercontent.com/gecut/demo.mro24.ir/409a1ca97f325ec743f9eecbead60271037dbc23/public/fonts/peyda-$weight.woff2"
  done
  ```

  Done when `git status --short` lists nine new files, each of 26 to 30 KB and beginning with `wOF2`.
- [x] **Step 2: One font.** `root.layout.server.tsx` imports `shopFont` from `./_peyda-font.constants`. Delete `_free-font.constants.ts`, the alias `@shop-font` in `tsconfig.json`, and `hasShopFont` with its `resolveAlias` in `next.config.ts`, with the imports that nobody uses any more. Correct the comment in `_peyda-font.constants.ts`: the files are in the repository. Two tests replace `next/font/google` (`site-chrome/sitemap.service.server.test.ts`, `shared/lib/seo.service.server.test.ts`): they now replace `next/font/local` with `{ default: () => ({ variable: "" }) }`. `git grep -n "@shop-font\|hasShopFont\|_free-font" -- apps` finds nothing.
- [x] **Step 3: Error page.** `global-error.page.client.tsx` draws its own `<html>` and has no font variable, so it falls back to Tahoma. Import the same `shopFont` and add `shopFont.variable` to its class.
- [x] **Step 4: Check.** `pnpm --filter web build`, then open `/`: `document.fonts` holds the family of `shopFont` in four weights, four `.woff2` files are preloaded, and no Vazirmatn is loaded. Compare `/`, `/shop` and a product with the demo at 390 and 1280 px: no cut text, no new line break in buttons, prices and the bottom bar. `pnpm exec turbo prune web --docker --out-dir <a folder outside the repository>` keeps the nine files in `full/apps/web/src/styles/fonts`.
- [x] **Step 5: Docs and commit.** The four documents say that the shop uses Peyda, that the files are in the repository and which four are loaded. `feat(web): build the storefront with the Peyda font`.

---

### Task 2: The first screen is white

**Decision:** the header and `<main>` together are never shorter than the large viewport (`lvh`). Not `svh`: the new Safari shows the page below its own bar, so the footer would still be seen there. Not `dvh`: it moves the footer while the visitor scrolls. No wrapper around header and `<main>`: the sticky header would leave the screen with the wrapper.

**Files:**
- Modify: `apps/web/src/modules/site-chrome/storefront.layout.server.tsx`
- Test: create `apps/web/e2e/first-screen.e2e.ts`

- [x] **Step 1: Failing test**, with `phone` from `_storefront`, for `/`, `/shop`, `/blogs`, `/contact`, `/terms` and `/shop/no-such-product`, at 390×844 and 430×932:

  ```ts
  const footerTop = await page.locator("footer").evaluate((footer) => footer.getBoundingClientRect().top);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(footerTop, address).toBeGreaterThanOrEqual(await page.evaluate(() => window.innerHeight));
  ```

  And once: on `/shop` after a scroll of 600 px the row with the search stays at `top: 0`.
- [x] **Step 2: Run it** on the rig build `testing`: `pnpm --filter web e2e first-screen`. At least one short page fails. If none does, add a shorter page before you go on.
- [x] **Step 3: Implement.** On `<main>`: `min-h-[calc(100lvh-9rem)] md:min-h-[calc(100lvh-4.5rem)]`. The two numbers are the height of the header on a phone (72 + 72 px) and from `md` (about 70 px); measure them once and correct them if they differ. The `mt-20` of the footer is the reserve. Say in a comment where the numbers come from.
- [x] **Step 4: Check.** The test is green. The empty `/cart`, which has no footer, got no scrolling of its own. `e2e/weight.e2e.ts` keeps its layout shift below 0.02.
- [x] **Step 5: Commit.** `fix(web): keep the footer below the first screen`

---

### Task 3: The page shows below the bar of the new Safari

**What is known:** Safari 26 ignores `theme-color` and gives its bar a solid colour when a `fixed` or `sticky` element with a background covers the last pixels of the screen, is about 90 % as wide and is higher than 10 px. Without one the page shows through. `pointer-events: none` does not help. Source: [safari-color-tinting](https://github.com/andesco/safari-color-tinting), which reads the WebKit code, not Apple; a [fix in another project](https://github.com/hiddify/hiddifypanel/pull/319) saw the same on an iPhone. The white strip in `_bottom-navigation.comp.client.tsx` is exactly such an element.

**Decision:** remove the strip and keep the place of the black bar, `1rem` above the safe area. This leaves the demo on purpose, as the owner asked: on every phone the page is now seen in the gap under the black bar. Name it in the report as an exception.

**Files:**
- Modify: `apps/web/src/modules/site-chrome/_bottom-navigation.comp.client.tsx`
- Test: `apps/web/e2e/first-screen.e2e.ts`

- [x] **Step 1: Failing test** at 390×844: of all elements of the page that are `fixed` or `sticky`, have a background that is not transparent and are at least 80 % as wide as the screen, none reaches `innerHeight - 4` while no sheet is open. And `nav[aria-label="ناوبری پایین موبایل"]` ends 16 px above the edge, because the safe area is 0 there.
- [x] **Step 2: Run it.** The strip fails it.
- [x] **Step 3: Implement.** Delete the strip and its comment. Keep `viewportFit: "cover"` and `bottom-[calc(1rem+env(safe-area-inset-bottom,0px))]`. Say in a comment on the `nav` that nothing `fixed` may reach the bottom edge, and why.
- [x] **Step 4: Check.** Test green. At the end of `/` the last line of the footer can be read above the black bar. On `/cart` and `/checkout` the last button is free: they have `pb-28`.
- [x] **Step 5: Commit.** `feat(web): let the page show below the bar of Safari`
- [ ] **Step 6: Real iPhone (owner).** Chromium proves nothing about Safari. Ask for these five looks on iOS 26 or newer and write the answers into this file:
  1. `/` at scroll 0: white below the bar of Safari, no footer.
  2. Scrolled: the page is seen through the bar.
  3. The black bar stands completely above the bar of Safari, with the bar large and small.
  4. A sheet opens and closes: the bar of Safari takes no colour that stays.
  5. Installed on the home screen: the black bar is clear of the home indicator.

  If 3 or 4 fails, come back with a screenshot before you change more. Do not guess at an offset, and do not read the user agent.

---

### Task 4: Measure the sheets and drawers

**The complaint of the owner, for tasks 4 to 6:** opening a drawer or a bottom sheet lags badly. The blur behind it hits at once instead of coming gradually.

**Files:**
- Modify: `apps/web/scripts/rig/measure.mjs`, `docs/architecture/STOREFRONT-PERFORMANCE.md` (one line that names the new part)

**Produces:** `pnpm --filter web measure overlays --build=<name> --out=<name>`. Tasks 6, 21 and 24 use it.

- [x] **Step 1: New part `overlays`** beside `measureNavigation`, with the `phone` profile and its slowed processor. Openers: product sheet (a card on `/shop`), menu (header on `/`), filter sheet (`/shop`), sign-in sheet (menu, as a guest). For each: first opening, closing, second opening. Record in `requestAnimationFrame` from the press on, until the panel `[data-slot="sheet-content"]` keeps its place for five frames:
  - `start`: ms from the press to the first frame in which the panel has moved
  - `travel`: ms from there until it stands
  - `longest`: the longest frame in ms, and `slow`: the number of frames over 32 ms
- [x] **Step 2: Run it** on the build `before`. Done when all four openers give numbers in three runs. Write the table into this file, below this step.

  Build `before`, phone profile, three runs, median (lowest–highest):

  | | Start ms | Travel ms | Longest frame ms | Frames over 32 ms |
  | --- | --- | --- | --- | --- |
  | product: first | 195 (180–253) | 495 (481–510) | 155 (154–166) | 4 (3–4) |
  | product: close | 176 (154–176) | 216 (210–222) | 92 (82–109) | 2 |
  | product: second | 145 (143–175) | 442 (440–446) | 117 (114–148) | 2 |
  | menu: first | 267 (207–274) | 270 (266–282) | 197 (147–204) | 3 |
  | menu: close | 228 (207–305) | 103 (99–104) | 129 (120–225) | 3 (3–4) |
  | menu: second | 198 (163–208) | 276 (273–278) | 135 (125–169) | 3 |
  | filters: first | 345 (291–446) | 478 (477–515) | 271 (211–338) | 4 (3–5) |
  | filters: close | 178 (153–196) | 315 (312–319) | 135 (123–151) | 2 (1–2) |
  | filters: second | 172 (160–196) | 479 (478–483) | 136 (116–143) | 2 |
  | sign-in: first | 360 (348–528) | 473 (470–479) | 267 (267–371) | 4 |
  | sign-in: close | 184 (179–220) | 316 (308–329) | 130 (114–158) | 2 (2–3) |
  | sign-in: second | 290 (288–319) | 468 (467–470) | 215 (212–222) | 4 |

- [x] **Step 3: Say what it cannot prove** in the document: the rig has no graphics chip of a phone, so it shows script work and steps, not the cost of the blur.
- [x] **Step 4: Commit.** `test(web): measure how sheets open`

---

### Task 5: The blur and the dim come gradually

**The cause, read in the code:** the last rule about sheets in `globals.css`, `@media (hover: none) and (pointer: coarse)`, sets `backdrop-filter: none` while a sheet or a dialog moves. On a phone the blur of 8 px is switched on in one frame when the sheet stands, and off in one frame when it closes. That is the hit. `eabf87e` added the rule against dropped frames; the demo does not have it. Besides, the dim is done after 200 ms while the sheet still moves: React Aria scrolls it in, and the browser chooses the length.

**Decisions:**
- The filter has the same value in every frame. Only the `opacity` of the backdrop changes, so dim and blur come and go together.
- 300 ms in, 200 ms out, `ease-out`, for sheet and dialog.
- Keep `@starting-style` and `animation: none` on the sheet: the view timeline of HeroUI sticks at `opacity: 0` when one sheet gives way to another.
- Never set `transform` or `position` on the panel of a sheet: React Aria owns its movement.

**Files:**
- Modify: `apps/web/src/styles/globals.css`
- Test: create `apps/web/e2e/overlays.e2e.ts`

- [x] **Step 1: Failing tests** with `phone` from `_storefront`. Assert first that `matchMedia("(hover: none) and (pointer: coarse)")` matches, or the tests prove nothing. Record `backdropFilter` and `opacity` of `[data-slot="sheet-backdrop"]` in every animation frame, from the press until 400 ms after the sheet stands, and again while it closes:

  ```ts
  expect(new Set(frames.map((frame) => frame.filter)).size, "the blur never switches").toBe(1);
  expect(new Set(frames.map((frame) => frame.opacity)).size, "the dim comes gradually").toBeGreaterThan(4);
  expect(frames.at(-1)?.opacity).toBe("1"); // after closing: "0", or the element is gone
  ```

  - `the blur and the dim of a sheet come and go gradually`, for the product sheet, the menu, the filter sheet and the sign-in sheet
  - `a sheet that is closed while it opens goes back from where it is`: close after 100 ms; no later frame has a higher opacity than the one before it
  - `a sheet that gives way to another one keeps its dim and its blur`: menu, then sign-in; at the end opacity 1 and `blur(8px)`
  - `a dialog on a computer does the same`, at 1280 px with `[data-slot="modal-backdrop"]`
  - `with reduced motion the backdrop is there in the first frame`, with `reducedMotion: "reduce"`
- [x] **Step 2: Run** `e2e overlays`. The first test fails with two values of the filter.
- [x] **Step 3: Implement.** Delete the media rule with its comment; nothing replaces it, because the rule above it with `!important` already wins over the same rule in HeroUI. Then:

  ```css
  :root { --overlay-in: 300ms; --overlay-out: 200ms; }
  /* backdrop of a sheet, open:   transition: opacity var(--overlay-in) ease-out; */
  /* backdrop of a sheet, closed: transition-duration: var(--overlay-out); */
  .modal__backdrop.modal__backdrop--blur[data-entering="true"] { animation-duration: var(--overlay-in); }
  .modal__backdrop.modal__backdrop--blur[data-exiting="true"] { animation-duration: var(--overlay-out); }
  ```

  Keep the rule for reduced motion. Say in one comment why the filter never changes.
- [x] **Step 4: Check.** `e2e overlays` and `e2e navigation` are green. The reviewer runs `review-animations` on the diff.
- [x] **Step 5: Commit.** `fix(web): let the blur behind a sheet come gradually`
- [ ] **Step 6: Real phones (owner).** An iPhone and a mid-range Android, product sheet and menu, five times each: smooth, and the blur comes with the sheet? If a phone cannot hold it, **controller decides** by this ladder and stops at the first step that holds: 8 px, then 4 px on touch devices, then only the dim on touch devices. Each step has one value during the whole movement. A blur that switches on after the movement is not on the ladder.

---

### Task 6: Nothing else works while a sheet moves

**Files:**
- Modify: `apps/web/src/shared/ui/overlay.provider.client.tsx`, `apps/web/src/shared/ui/late-part.comp.client.tsx`, `apps/web/package.json`; the openers that step 3 names
- Test: `apps/web/e2e/overlays.e2e.ts`

- [x] **Step 1: Trace.** With the slowed processor, record a performance trace of the first opening of the product sheet and of the menu. List every task over 50 ms between the press and the end of the travel: length, function, file. Three suspects: the page behind becomes `inert` right after the travel, the content mounts during it, the code of the part (`LatePart`) is not there yet.
- [x] **Step 2: Dead weight.** `registerDrawerProperties` prepares a drawer of Base UI, but no source file imports `@base-ui/react` or `vaul`. Delete the function, `drawerProperties`, the effect that calls it and both packages. `pnpm check-types`, the build and `e2e overlays` stay green, and `measure overlays` shows no longer `start`.
- [x] **Step 3: Controller decides** one repair for each row of step 1, or writes the reason for none. Decided already: when the trace shows that the visitor waits for the code of a part, `LatePart` gets a function that starts `load()` and the opener calls it on `pointerdown`; a second call shares the first.
  Decided after the trace (press to end of travel, processor four times slower):

  | Found | Decision |
  | --- | --- |
  | React Aria writes `timeline-scope` on `<html>` with every sheet, and the whole page gets its style again: 20 to 64 ms, in the sign-in sheet twice | Left for task 21. `timeline-scope: none !important` on `html` takes the cost away (70 to 2.6 ms on `/`), but the sheet behind another one then stands small and jumps when the front one closes. No patch of the package: it would have to be checked with every upgrade |
  | A press before the code is there: product 670 to 711 ms instead of 131 to 168, menu 795 to 878 instead of 203 to 219 | `pointerdown` starts the load, as decided above |
  | The menu leaves after 150 ms, its backdrop needs 200: the last 16 % go in one frame | 150 ms out for the sheet from the side |
  | The page becomes `inert` after the travel: 76 to 168 ms | None: nothing moves then, and the keyboard needs it |
  | The product renders while its sheet moves: 57 to 73 ms | None: the price never waits for a movement |
  | The sheet of a return leaves the focus on `body` | The focus goes back to its button |

- [x] **Step 4: Implement** these repairs, each with a test that fails before.
- [x] **Step 5: Walk every opener** at 390 px: product card, menu, filters, sign-in, address with map, delivery address, profile, cancel, return, refund, review. For each: nothing in the sheet jumps while it moves, a swipe closes it, focus returns to the opener. Report one line for each.
- [x] **Step 6: Check and commit.** `measure overlays` against task 4: no `start`, `longest` or `slow` is worse. `perf(web): keep the frames of a moving sheet free`

---

### Task 7: The packages and the skill of TanStack Query

**Files:** `apps/web/package.json`, `pnpm-lock.yaml`, `skills-lock.json`, `.claude/skills`, `.agents/skills`, `AGENTS.md` §2, `apps/web/AGENTS.md`

- [x] **Step 1: Packages.** Move `@tanstack/react-query` (to `^5.109.0`) and `@orpc/tanstack-query` (1.17.x) from `devDependencies` to `dependencies` of `apps/web`.
- [x] **Step 2: Skill.** From the root: `npx -y skills@1.5.0 add DeckardGer/tanstack-agent-skills --skill tanstack-query-best-practices --agent claude-code universal --copy -y`. Keep that version: newer ones rewrite the whole `skills-lock.json`. The diff of that file must be one entry.
- [x] **Step 3: Read the skill** before you commit it: it must hold only advice about TanStack Query. Add its row to `AGENTS.md` §2 and to the registry in `apps/web/AGENTS.md`, with the note: for server rendering the Next.js guide in `node_modules/next/dist/docs` wins, because the skill knows no Cache Components.
- [x] **Step 4: Check and commit.** `pnpm install --frozen-lockfile`, all checks. `chore(web): add TanStack Query and its skill`

---

### Task 8: One query client for each browser window

**Files:**
- Create in `apps/web/src/shared/lib`: `query-client.service.client.ts`, `_public-query.util.ts`, `api-queries.adapter.client.ts`, `visitor-query.hook.client.ts`, each with a test beside it except the adapter
- Modify: `shared/lib/api.adapter.client.ts`, `shared/lib/client.ts`, `modules/site-chrome/storefront.provider.client.tsx`, `test/run-feature.tsx`

**Produces:**

```ts
export function shopQueryClient(): QueryClient;
export const apiQueries = createTanstackQueryUtils(browserApi);
/** `data` is undefined and nothing is asked before hydration and for a known guest. */
export function useVisitorQuery(options): { data; isError: boolean; refetch };
/** True for `catalog` and `content`. Everything else belongs to a person. Keys look like `[["wishlist", "list"], { input, type }]`. */
export function isPublicQueryKey(key: QueryKey): boolean;
```

**The client.** This code was run against 5.109.0. A `WeakMap` by window, because code outside React needs the client and each `runFeature` opens a window of its own. The server gets a new client each time, so it never keeps anything of a visitor.

```ts
const clients = new WeakMap<Window, QueryClient>();
const create = () => new QueryClient({ defaultOptions: {
  mutations: { networkMode: "always", retry: false },
  queries: { gcTime: 5 * 60_000, networkMode: "always", refetchOnReconnect: false, refetchOnWindowFocus: false, retry: false },
} });

export function shopQueryClient(): QueryClient {
  if (typeof window === "undefined") return create();
  const known = clients.get(window);
  if (known) return known;
  const client = create();
  const personal = { predicate: ({ queryKey }: { queryKey: QueryKey }) => !isPublicQueryKey(queryKey) };
  const forgetPerson = () => {
    void client.cancelQueries(personal);
    client.removeQueries({ ...personal, type: "inactive" });
    void client.resetQueries(personal);
  };
  clients.set(window, client);
  window.addEventListener(signedInEvent, forgetPerson);
  window.addEventListener(signedOutEvent, forgetPerson);

  return client;
}
```

**The hook.** The snapshot of the server says "guest". So a part that hydrates late draws what the server drew, and then the data.

```ts
const isGuest = () => !visitorHint(document.cookie).session;
// `subscribe` listens for signedInEvent and signedOutEvent.
const isUnknown = useSyncExternalStore(subscribe, isGuest, () => true);
const query = useQuery({ ...options, enabled: !isUnknown && options.enabled !== false });
return { data: isUnknown ? undefined : query.data, isError: !isUnknown && query.isError, refetch: query.refetch };
```

- [x] **Step 1: Failing tests:**
  - `each browser window has a client of its own, and the server keeps none`: two windows, two clients; without `window` two calls give two clients
  - `a sign-out drops what belongs to a person, also an answer on its way, and keeps the catalog`
  - `a part that hydrates late draws what the server drew, then the data`: `hydrateRoot` with a full cache; `onRecoverableError` is never called
  - `a known guest causes no call`
  - `a change without a line fails at once and is not sent later`: `onlineManager.setOnline(false)`, the mutation runs and rejects; after `setOnline(true)` no second call
  - `an aborted request writes no log line, and a lost connection still does`
- [x] **Step 2: Implement.** In the `catch` of `api.adapter.client.ts`, first line: `if (request.signal.aborted) throw error;`. `QueryClientProvider` with `shopQueryClient()` is the outermost provider of `StorefrontProviders` and of `runFeature`.
- [x] **Step 3: Traps.** Use neither `dehydrate()` nor `initialData` here: both read `Date.now()`, which is a build error on a stored page. Nothing reads a query yet: no behaviour changes in this task.
- [x] **Step 4: Check and commit.** `feat(web): give each browser window a query client`

**Controller's decisions (task 8):** a sign-out sets each personal query back with `query.reset()` and asks nothing: `resetQueries` asked once more as a guest, and a cookie that outlived its session made that a loop. A sign-in still uses `resetQueries`. The budget of the article page rises from 335 to 345 KB: the client and its provider are 9 KB Brotli on every page of the shop.

---

### Task 9: The signed-in person

**Files:** modify `shared/lib/current-user.service.client.ts`, `modules/site-chrome/account.feature.client.ts`; `auth/auth-page.feature.client.ts` and `session-check.service.client.ts` only when a test needs it.

**Keep:** `fetchCurrentUser(): Promise<SessionUser>` asks every time, shares a call on its way, and rejects with `UNAUTHORIZED` for a known guest without a call. `useSiteChromeAccount(): { isMember: boolean }`.

**Trap, checked:** a sign-in cancels the query on its way, and a waiting `fetchQuery` then rejects with `CancelledError`. Ask again, or `checkSession` says `unknown` after every sign-in:

```ts
try {
  return await shopQueryClient().fetchQuery({ ...apiQueries.auth.me.queryOptions({ input: {} }), staleTime: 0 });
} catch (error) {
  if (error instanceof CancelledError) return fetchCurrentUser();
  throw error;
}
```

- [x] **Step 1: Failing test** `a question about the person that a sign-in interrupts is asked again`: two callers, a sign-in in between; both get the second person, and there are two calls.
- [x] **Step 2: Implement** `fetchCurrentUser` as above. `singleFlight` and the two listeners in that file go.
- [x] **Step 3:** `useSiteChromeAccount` becomes `useVisitorQuery` on `auth.me` with `staleTime: 60_000` and `isMember: data !== undefined`. Its effect, listeners and `revision` go. Its tests keep their expectations.
- [x] **Step 4: Weight.** `e2e weight`. Measured alone: 11.0 KB Brotli for the core, 14.2 KB with the oRPC utilities and hydration. Raise a budget only by what you measured and say why in the commit. More than 15 KB: stop and report which import it is.
- [x] **Step 5: Check and commit.** `e2e tabs` green. `feat(web): keep the signed-in person in TanStack Query`

---

### Task 10: Wishlist

**Files:** modify `shared/lib/wishlist.hook.client.ts`; create `shared/lib/wishlist.hook.client.test.ts`; delete `shared/lib/_wishlist-store.service.ts` and its test in the same commit.

**Keep:** `changeWishlist(productId, wished): Promise<"added" | "removed" | "signed-out">`, `useWishlist(productId): boolean`, `useWishedProducts(): null | ReadonlySet<number | string>`, the type `WishlistResult`.

**Decisions:**
- One query, key `apiQueries.wishlist.list.queryKey({ input: {} })`. Its `queryFn` calls `fetchCurrentUser()` first, then the list, and returns the ids as an array. `staleTime: Infinity`; what makes it old is an event below.
- `useWishlist` reads it with `useVisitorQuery` and `select: (ids) => ids.includes(productId)`, so a change draws only its own heart. `useWishedProducts` invalidates when the page opens, and gives the same `Set` until the ids change.
- A change runs outside React, one after the other. Checked: a failed one does not hold the next.

  ```ts
  new MutationObserver(client, {
    mutationFn: () => (wished ? browserApi.wishlist.add({ productId }) : browserApi.wishlist.remove({ productId })),
    onMutate: () => client.cancelQueries({ queryKey }),
    onSuccess: ({ productIds }) => { client.setQueryData(queryKey, productIds); tellOtherTabs("wishlist"); },
    onError: () => { void client.invalidateQueries({ queryKey }); },
    scope: { id: "wishlist" },
  }).mutate();
  ```
- A known guest gets `"signed-out"` without a call. A signed-out error also gives `"signed-out"`; every other error is thrown.
- There is no optimistic value, as today. A list that cannot be read again leaves the hearts as they are: TanStack keeps the old data.
- A message of another tab: invalidate, with `refetchType: "none"` while the page is hidden. `onPageShown` then calls `refetchQueries({ queryKey, stale: true, type: "active" })`.

- [x] **Step 1: Tests first.** Write the 13 cases of `_wishlist-store.service.test.ts` again with `runFeature`, under the same names. They must pass on the **old** code. A case that cannot be written from outside: stop and report it.
- [x] **Step 2: Add** `a heart that hydrates late shows no error and then the right state`.
- [x] **Step 3: Replace the store.** The same tests pass, no expectation changed.
- [x] **Step 4: Check and commit.** `e2e tabs` green. `refactor(web): keep the wishlist in TanStack Query`

**Controller's decisions (task 10, for tasks 11 and 12 too):** a change remembers its person with `rememberPerson()`. When somebody else is there at the end it writes nothing and invalidates, and a change that still waits is not sent. `onSuccess` cancels once more before it writes: a reading that started during the change is older than its answer. Budgets: `/` 381 KB, `/blogs` 351 KB, as measured with `useQuery` and `MutationObserver` on these pages.

---

### Task 11: Stock alerts

**Files:** modify `catalog/stock-alert.feature.client.ts`; delete `catalog/_stock-alert-store.service.ts` and its test.

**Keep:** `useStockAlert(variantId, { tell }): { isOn: boolean; press: () => void }`, `_stock-alert.util.ts` with its five views, all texts.

**Decisions:** the same pattern as task 10 with the key `apiQueries.stockAlerts.list` and `scope: { id: "stock-alerts" }`. The states map like this: no data yet is `loading`, a known guest or a signed-out error is `guest`, any other error without data is `failed`, data is `ready`. `not-offered` is an answer of a change, not of the list: keep it as a query value `{ kind: "not-offered" }` with `setQueryData`. After every other failure invalidate, because the shop may have saved the request. `press` on `failed` calls `refetch`. No message to other tabs: there is none today.

- [x] **Step 1:** The seven tests of `stock-alert.feature.client.test.ts` pass before and after, unchanged. Move each case of the store test that they do not cover into that file first, and see it pass on the old code.
- [x] **Step 2:** Replace the store. Check and commit: `refactor(web): keep the stock alerts in TanStack Query`

---

### Task 12: Addresses

**Files:** modify `account/delivery-address.feature.client.ts` and its test; delete `account/_address-store.service.client.ts`.

**Keep:** the whole return shape of `useDeliveryAddress`, its option `initial` (task 14 decides about it), all texts.

**Decisions:**
- Key `apiQueries.customers.listAddresses.queryKey({ input: {} })`, `staleTime: Infinity`; `open()` invalidates it.
- `initial` is written into the cache by the effect that starts the feature, as today, and is what shows until then.
- A change shows at once. `onMutate`: cancel, keep `before = getQueryData`, write the new list. `onError`: write `before` back only when `getQueryData(key)` is still the list of this change; otherwise invalidate. Then `tell`.
- `take(saved)` is `setQueryData`. A failed reading leaves the list as it is.

- [x] **Step 1: Failing test** `two refused changes in a row bring back the last list the shop knew`.
- [x] **Step 2: Replace the store.** The seven tests of the file pass unchanged.
- [x] **Step 3: Check and commit.** `e2e tabs` green. `refactor(web): keep the addresses in TanStack Query`

**Controller's decisions (task 12):** the cache holds only what the shop knows, and the changes that still wait are applied when the list is read (`useMutationState`). The `onMutate` with `before` above took back to a list that held another unconfirmed choice, so a refused address could stay the default when the reading after it failed. Changes run one after the other. A dashboard that Next keeps no longer writes its old `initial` over a newer choice.

---

### Task 13: Orders and returns

**Files:** modify `orders/card.feature.client.ts`, `orders/returns.feature.client.ts` and their tests.

**Stay as they are:** `orders/_return-submit.feature.client.ts` and `checkout/purchase-event.feature.client.ts`. Both look whether something has really arrived, so they must never read a cache.

**Decisions:**
- Order detail: `apiQueries.orders.detail` with the order id, `staleTime: 0`, `enabled: isOpen`. `onChanged` is called once for each new answer. The error text is the one of today.
- After a payment visit, a cancellation or a return: invalidate that order. None of them is a mutation with a retry, and the payment key stays one per card.
- `returns.options`: `staleTime: 0` and `gcTime: 0`. It is asked on every opening, and the old options never show first: a return may have become impossible.

- [x] **Step 1: Failing test** `an order that is opened again is read again`: the old invoice stays until the new one is there, and there are two calls.
- [x] **Step 2: Move the detail,** then the options. All tests of both files pass.
- [x] **Step 3: Check and commit.** `refactor(web): read orders and return options with TanStack Query`

**Controller's decisions (task 13):**
- The return options stay in the state of the hook and every press asks the shop. A query with `gcTime: 0` lost the open form, with its text and photos, on a page that Next keeps, and gave nothing in return.
- The order detail has `gcTime: Infinity` for the same reason. A sign-in or a sign-out still removes it.
- A new phone number or password is announced as a renewed session (`announceSessionRenewed`): the personal queries are read again and nothing is emptied. Before, the header said "guest" and the invoice went for a round trip.
- The list hears only the newest reading of an order, also after a card was mounted again.

---

### Task 14: Hydration on `/profile`, go or no-go

**Files:** `account/dashboard-route.page.server.tsx`, `account/delivery-address.feature.client.ts`, the dashboard that passes `initial`.

`/profile` reads the addresses on the server and passes them as `initial`. Nothing is hydrated on a stored public page: its HTML and its tags do that job.

- [x] **Step 1: Build it.** Below `requireSession` and inside `FreshVisit`: a new `QueryClient`, `setQueryData` with the addresses, `<HydrationBoundary state={dehydrate(client)}>`. `dehydrate()` is allowed here because the page is drawn for each request. The dashboard reads with a plain `useQuery`, so the addresses stand in its HTML; the header stays on `useVisitorQuery`. Remove `initial`.
- [x] **Step 2: Measure** these five and report yes or no with the number:
  1. the addresses are in the HTML of `/profile`
  2. opening `/profile` makes no call for addresses
  3. a change in the header shows in the dashboard
  4. after a sign-out and the sign-in of another member nothing of the first one shows (`e2e tabs`)
  5. no public page got heavier (`e2e weight`)
- [x] **Step 3: Controller decides.** Five times yes: commit `feat(web): hydrate the addresses of the dashboard`. Otherwise take it back and keep `initial`. Write the decision and the numbers below this step.

**Controller's decision (task 14): no go, `initial` stays.** Measured on `/profile`:

| Question | Answer |
|---|---|
| 1. Addresses in the HTML | yes, before and after |
| 2. No call for addresses | **no**: one `GET` on each of three loads, before and after. The header makes it |
| 3. A change in the header shows in the dashboard | yes |
| 4. Nothing of the first member after the sign-in of another | yes (`tabs` 12/12) |
| 5. No public page heavier | yes (`weight` 9/9) |

The code was 7 lines shorter and not easier to understand. Hydration also has faults that `initial` does not have, shown in a test: a kept dashboard writes the list of the person before back into the cache after a sign-out, a part that hydrates late beside the header's query throws a hydration error, and a server clock that differs from the browser's makes an old list win or a new one lose.

---

### Task 15: Search suggestions and articles

**Files:** modify `search/_suggestions.feature.client.ts`, `search/_suggestions.util.ts`, `articles/list.feature.client.ts` and their tests.

- [x] **Step 1: Search.** `useQuery` on the same call, `staleTime: SUGGESTION_LIFETIME_MS`, `placeholderData: keepPreviousData`, `signal` handed on. Keep the pause of 180 ms, "loading" only after 300 ms, and the type `SuggestionState`. Delete `createSuggestionCache` with its two tests. Commit `refactor(web): read search suggestions with TanStack Query`.
- [x] **Step 2: Articles.** `apiQueries.content.listArticles`, `staleTime: 5 * 60_000`, `placeholderData: keepPreviousData`, `signal` handed on. `enabled` is false for the first view, which comes with the page. Only typing waits 250 ms: keep the typed words in the state, and a second state for the words that are asked. A failure is told once for each view. `answers`, `answer` and `tellRef` go. Commit `refactor(web): read articles with TanStack Query`.
- [x] **Step 3:** All tests of both files pass without a changed expectation, apart from the two that were deleted.

**Controller's decisions (task 15):**
- No `keepPreviousData` in the search and the articles, against steps 1 and 2. It stands in with the data of the last key, which is not always what is on the screen: a category that was pressed and left appeared under the typed words. It also ends when an answer fails. The reducer of the search and the state `last` of the articles keep the list.
- Only a fresh answer in the cache skips the pause for typing.

---

### Task 16: Shelves and cart suggestions

**Files:** modify `landing/shelves.feature.client.ts`, `carts/suggestions.feature.client.ts` and their tests.

- [x] **Step 1: Shelves.** `apiQueries.catalog.listing` for the chosen category, `staleTime: 5 * 60_000`, `enabled` only after a press and not for the first shelf. A press on a failed category calls `refetch`. `asked` and `read` go; `Shelf` keeps its three kinds. Commit `refactor(web): read the shelves with TanStack Query`.
- [x] **Step 2: Cart suggestions.** `apiQueries.catalog.suggestions` with the sorted ids, `staleTime: 5 * 60_000`, `enabled: !isEmpty`, `placeholderData: keepPreviousData`. A count that changes asks nothing. A failure stays silent. The lines after the effect, which choose what is shown, stay. Commit `refactor(web): read cart suggestions with TanStack Query`.
- [x] **Step 3:** All tests of both files pass without a changed expectation.

**Controller's decisions (task 16):**
- The cart suggestions keep the last real answer in a small state and use no `keepPreviousData`, for the reasons of task 15.
- A category that failed is asked once more when a kept page is shown again. It is one public call and can heal the shelf, so it stays.
- A shelf that was not shown for five minutes loads again when it is chosen: public data keeps the default `gcTime`.

---

### Task 17: The product sheet

**Files:** modify `catalog/quick-view.feature.client.ts` and its test.

**Decisions:** `apiQueries.catalog.detail` with the slug, `staleTime: 0`, `gcTime: 0`, `enabled: slug !== null`, `signal` handed on. The sheet shows the price of now: while a product is read again it shows `loading`, never the old answer. `gone` and `failed` stay different. While the sheet closes (`slug` is null) the last view stays. `retry` is `refetch`.

- [x] **Step 1: Failing test** `a product that is opened again shows the new price, never the old one first`.
- [x] **Step 2: Implement.** All tests of the file and `e2e overlays` pass.
- [x] **Step 3: No prefetch of the product.** It would be a second call for the same price. Task 22 may come back to it with a number.
- [x] **Step 4: Commit.** `refactor(web): read the product sheet with TanStack Query`

---

### Task 18: Spike: the cart

A try in a worktree of its own. The cart works, and a mistake here costs money, so "stays as it is" is a good result.

**Move only the read of the cart:** `carts/_loader.service.ts` and the part of `carts/_state.service.ts` that keeps the answer of the server. **Do not touch** `carts/_sync.service.ts`: its queue drops a waiting quantity when a newer one comes, and a mutation `scope` sends all of them. `cart.get` without a cookie creates a guest: no cookie, no call.

- [x] **Step 1: Build the try,** without changing an expectation in a test.
- [x] **Step 2: Report** yes or no with the number:
  1. every test of `modules/carts`, `e2e tabs` and `e2e navigation` are green
  2. the files that were touched lost at least a quarter of their lines without tests
  3. an add and a change of quantity make no extra call (`callsOf("browserToApi")`)
  4. the weight budgets hold
- [x] **Step 3: Controller decides.** Four times yes: bring it over, `refactor(web): read the cart with TanStack Query`. Otherwise throw the worktree away and write the numbers and the reason below this step.

**Controller's decision (task 18): no go, the cart stays as it is.**

| Question | Answer |
|---|---|
| 1. All tests green without a changed expectation | **no**: 23 tests of the loader and the state hold the inner interface that would go. The tests of the features pass (284/284) |
| 2. A quarter fewer lines | **no**: 603 to 545 (-9.6 %) in the five files |
| 3. No extra call | not measured |
| 4. Weight | not measured |

The rules of the read (an answer on its way is older than a change, wait for the queue, one second try) stay hand-written in both versions. A reading that is cancelled with data in the cache answers with the old cart, and `setItem` sends absolute quantities, so one forgotten check would overwrite a cart and look like a success.

---

### Task 19: Spike: the preview of the checkout

The same way as task 18, with the same four questions for `modules/checkout` (3: an opened checkout makes no extra call). Move only the reads in `checkout/panel.feature.client.ts`.

**Two rules decide before the numbers:** an amount from the cache never looks like a new one, because the order is made for the amount that the customer saw (`staleTime: 0`, `gcTime: 0`). And nothing is read again in the background while a payment is on its way.

- [x] **Step 1: Build the try** with a test for each of the two rules.
- [x] **Step 2: Report** the four answers.
- [x] **Step 3: Controller decides,** as in task 18. `refactor(web): read the checkout preview with TanStack Query`, or the reason below this step.

**Controller's decision (task 19): no go, the checkout stays as it is.**

| Question | Answer |
|---|---|
| Rule 1: an amount from the cache never looks like a new one | kept, and the code of today keeps it too |
| Rule 2: nothing is read in the background while a payment is on its way | kept, and the code of today keeps it too |
| 1. All tests green without a changed expectation | the unit tests yes (141 of 141); the browser tests were not run |
| 2. A quarter fewer lines | **no**: 378 to 389 |
| 3. No extra call | not measured |
| 4. Weight | not measured |

No answer of the preview may ever come from a cache, because the same choice can have another amount a moment later. Then the cache gives nothing, and it adds a fault: a session that is renewed in another tab cancels the reading of the amounts, and the amount of the choice before stays on the page with the button to pay.

---

### Task 20: Clean up and document the data

- [ ] **Step 1:** Delete what nobody imports any more: look at `single-flight.util.ts`, `_latest-request.util.ts` and the listeners of the sign-in events. Something that is still used stays.
- [ ] **Step 2:** `STOREFRONT-PERFORMANCE.md`, "State of the visitor": the sentence "There is no state library", the table and rules 1 to 6 say what is true now. `STOREFRONT-FEATURES.md`: where a query stands, and a recipe for a new one. `LAUNCH-CHECKLIST.md`: the five looks on an iPhone (task 3) and the two sheets on real phones (task 5).
- [ ] **Step 3: Commit.** `docs(web): describe the data of the visitor in TanStack Query`

---

### Task 21: The last goal: find everything that feels bad

**The goal of tasks 21 to 23:** nothing is left that makes a visitor feel lag, wrong motion, a jump or carelessness, from the skeletons on. You may use every suggestion of the design skills: `impeccable`, `emil-design-eng`, `animate`, `choreograph`, `review-animations`, `fix-layout-shift`, `mobile-native`, `break-ui`, `vercel-react-view-transitions`, `next-cache-components-optimizer`, `next-partial-prefetching-adoption`, `core-web-vitals`. `DESIGN-SKILLS.md` §1 and §5 win over a skill, and the global constraints hold. Better motion is often less motion: what a visitor sees many times a day is short or does not move. No new dependency for motion.

**Files:** modify `apps/web/scripts/rig/measure.mjs`; create `docs/superpowers/plans/2027-01-01-web-feel-findings.md`.

- [ ] **Step 1: New part `feel`** in `measure.mjs`. For every route of `apps/web/src/app`, as guest and as member, at 390 and 1280 px, with the slowed processor, it writes: layout shift of the load and after each press, tasks over 50 ms, ms from a press to the first change on the screen, place and height of the skeleton against the content, and a strip of pictures every 100 ms of the load. Commit `test(web): measure how the shop feels`.
- [ ] **Step 2: Walk, one agent for each group of routes:** home and magazine, listing and product, cart and checkout, profile, sign-in and the small pages. Each looks at the strips and presses everything: first load, change of page, Back, scroll, every control, every sheet, empty, long and failed data. It repairs nothing. Each finding is one row: number, route and size, what the visitor feels, cause as `file:line`, number that proves it.
- [ ] **Step 3: Start the list with these,** found in the code already:

  | Found | Repair, decided |
  | --- | --- |
  | `route-loading.comp.tsx` draws a banner and six cards for every route without a skeleton of its own | Each such route gets its own, with the frame, columns, radius and height of its content |
  | A skeleton flashes for a short wait | It stays invisible for the first 150 ms, by CSS. The content replaces it at once, without a fade: price and photo never wait |
  | `transition-all` in `_category-item`, `articles/carousel`, `landing/_hero`, `_overview-tab`, `_addresses-tab` | Name the properties: colours, `opacity`, `transform` |
  | The dots of both carousels change their `width` with a transition | The colour has a transition, the width changes at once |
  | `.unfold` moves `grid-template-rows` | Keep it when `feel` shows no frame over 32 ms, otherwise height at once and a fade with 8 px of `translate` |
  | `hover:scale` in `articles/card` and `_rating-input` | Must stand behind `(hover: hover)` in the built CSS |
  | `active:scale-95` in two places only | Every button and card answers a press with 0.97 in 160 ms |

- [ ] **Step 4: Controller decides** for each row: the repair with its exact values, or the reason for none. Order: the way to a purchase first (home, listing, product, cart, checkout); there lag, then jumps, then motion, then polish. Write the repairs into the findings file as `### Task 22.1`, `### Task 22.2` and so on. Each has at most three files, a test, a command that proves it, and fits one agent.
- [ ] **Step 5: Commit.** `docs(web): list what feels bad in the shop`

---

### Task 22: Repair what feels bad

- [ ] **For each task 22.x of the findings file,** one agent: the failing test where it can be measured, the repair with the values written there, checks, commit, push, state in the file. The reviewer runs `review-animations` on every diff with motion.
- [ ] **Skeletons:** extend the test of `[data-page-frame]` in `e2e/navigation.e2e.ts` to every route with a skeleton of its own. Skeleton and content have the same frame, to 1 px, at both sizes.

---

### Task 23: Walk again until nothing is found

- [ ] **Step 1:** Run `measure feel`, and send fresh agents over the same groups of routes. They have repaired nothing and do not get the list. **Controller decides** about what they find, as in task 21, and goes back to task 22.
- [ ] **Step 2: The goal is reached** when one whole walk finds nothing new and all of this holds. Write the numbers into the findings file:
  - every row is repaired, or has a reason that the owner can judge
  - layout shift stays below 0.02 on every route, and after every press that opens or loads something
  - every press changes something on the screen within 100 ms with the slowed processor
  - no task over 50 ms during a movement
  - with reduced motion nothing moves, and everything still works
  - no weight budget was raised for motion
- [ ] **Step 3: Document.** The rules that came out of this go into `DESIGN-SYSTEM.md`, "Loading states" and a new part "Motion". `docs(web): record how the shop moves and loads`

---

### Task 24: Prove and hand over

- [ ] **Step 1:** `rig build after`, `measure --build=after --out=after`, `report.mjs` against `before`. Peyda loads four files where Vazirmatn loaded one, so look at the largest paint of a phone by itself. Slower in two runs: report the numbers and ask the owner; do not drop a weight by yourself.
- [ ] **Step 2:** Full `e2e`, all checks, and the final review of the whole branch with "Review focus" in hand. Give the reviewer one part of the branch at a time: visual (1 to 6), data (7 to 20), feel (21 to 23).
- [ ] **Step 3:** Last push, every check of the pull request green, its body up to date, then mark it ready for review. In a cloud session: `gh api -X POST repos/gecut/mro24.ir/pulls/<number>/ccr/ready_for_review`. Do not merge.
- [ ] **Step 4:** Report: what moved, what stayed and why, the weight and the frames of a sheet before and after, every difference from the demo, findings without a repair, and what waits for the owner.

## After every task

```bash
(cd apps/web && bun test)
pnpm check-types && pnpm lint && pnpm check-workspace-boundaries && pnpm check-cycles && pnpm check-doctrine-names && pnpm check-design-tokens
pnpm --filter web build
```

Then commit and push. Browser tests run on the rig build `testing` (`pnpm --filter web rig build testing`, `rig up testing`, `pnpm --filter web e2e <name>`): where a task names them, and the full suite in task 24.

## Open for the owner

| What | Without it |
| --- | --- |
| Five looks on an iPhone with iOS 26 or newer | task 3 is built, not proven |
| Product sheet and menu on an iPhone and a mid-range Android | tasks 4 to 6 are measured without the graphics chip of a phone |
| Merge of the pull request | nothing is published |
