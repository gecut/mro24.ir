# Demo parity and the lean panel: implementation plan

**Goal:** the storefront has the pages, modals, sections, filters and texts of the demo and nothing else; the panel holds only the lists that this shop uses; the shop is ready for its first test in production.

**Spec:** the demo, commit `85988b8`, `docs/demo-archive` (`git show`, `git archive`), and the decisions below. The demo wins over `2026-12-31-mro-storefront.md` wherever the two disagree.

## Decisions of the owner (2026-12-31)

| Topic | Decision |
| --- | --- |
| Beyond the demo | Only: pay again, the message of a failed payment, terms and privacy, the error pages, and cancelling and returning as modals in the card of an order |
| Reviews | One collection. The home form and the review of an order write into it; staff approve and choose what the home page shows. The page of a product shows the approved reviews of orders that hold it |
| Promotional texts | Editable in the panel, empty at the start; an empty text hides its part |
| Address | Title, city and quarter, full address. Receiver and mobile come from the profile |
| Panel | Home banner, reviews and FAQ have their own places; lists without a use leave |
| Neshan | After the first test |

## Kept on purpose

- Codes of six digits (demo: four). Fewer digits weaken the sign-in, and the session design is not part of this work.
- Trust badges in the footer, shown only when their codes are set.
- One way of sending, the courier; the three ways of the demo are left out by an earlier decision of the owner.
- Technical addresses (`/shop`, `/blogs`, `/profile`) and the stored pages behind them.

## Global constraints

Those of `2026-12-31-mro-storefront.md` and `AGENTS.md`. Look and functionality stand in different files. One reviewed migration.

## Tasks

- [x] 1. Reviews: schema, contract, CMS, API
- [x] 2. Remove pages, navigation, tags, notifications, supplier requests and the settings that the demo does not show
- [x] 3. Home page: fixed order, slides, promotional texts; articles with reading time, featured, hashtags; sort «محبوب‌ترین»
- [x] 4. Address with three fields; profile with email; orders with their lines in the list
- [x] 5. Migration, seed, panel screens
- [x] 6. Web: header, drawer, search, footer, phone bar
- [x] 7. Web: home
- [x] 8. Web: catalogue, card, sheet, product page
- [x] 9. Web: cart and checkout
- [x] 10. Web: sign-in modal and page
- [x] 11. Web: dashboard with tabs
- [x] 12. Web: articles and contact
- [ ] 13. Docs, all checks, e2e, journeys, panel sweep, pictures beside the demo
