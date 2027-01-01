# Handover: the storefront branch, 2026-12-31

What `feat/mro-storefront-n773de` holds, what was proven by running it, and what is left. The readiness of the whole shop is in [LAUNCH-CHECKLIST.md](./LAUNCH-CHECKLIST.md). An earlier version of this file called the work complete when a review then found that the license did not reach the pages and that the courier accepted incomplete areas. This version replaces it.

## What was built

1. **Remote license** (`apps/web/src/modules/license`). A central server returns one signed verdict: `-1` shows a suspended page, `0` is normal, a number above 0 delays the reads of a real visit by that many ms. Off by default (`LICENSE_ENFORCE=off`). The central server is `apps/license`: [LICENSE.md](LICENSE.md).
2. **Courier areas.** The courier has either rings around the shop, each with a radius and one flat fee, or a list of provinces and cities with one price. The older carriers stay in the types for old orders.
3. **The storefront of the demo.** Every page was built again from the approved demo: fewer pages, more modals, nothing that the demo lacks except [a short list](../design/DESIGN-SYSTEM.md#the-demo-is-the-source).
4. **The panel for it.** One collection of customer reviews, the slides, the questions and the promotional texts each have their own place ([ADMIN-PANEL.md](../architecture/ADMIN-PANEL.md)). Collections without a use are gone, and the migration `20261231_230519_demo_parity` keeps the old reviews. Going back is only safe on a database without new addresses and reviews: restore the backup otherwise.
5. **Lists as files.** Staff download products, models, categories and brands as CSV, change them and bring them back after a preview; an admin also downloads orders and customers: [DATA-EXCHANGE.md](DATA-EXCHANGE.md).

## Proven by running

The speed row is from before the storefront was built again and was not measured since. The rows that start with "After the demo parity" are from 2027-01-01.

| Subject | Result |
| --- | --- |
| License, production build, signed answers of a local server | Suspended: 13 kinds of page show the notice, health stays 200. Delay of 1,500 ms: cart, checkout, orders and results wait, stored pages stay fast. Back to normal without a restart. A wrong nonce is refused |
| Courier, browser and panel | Three incomplete areas are refused with a reason. Inside a ring 40,000, beyond the rings no courier, an address without a point asks for the point, city list in and out |
| Sign-in | A wrong code is refused, then the right one works. A password is set, and a second browser signs in with it |
| Cart | Guest cart, more than the stock is refused, a changed price shows, a suggestion adds, a guest is sent to sign in |
| Checkout and payment (stand-in for Zibal) | A wrong discount code is refused, a good one works. A failed payment leaves the order payable. A cancelled order returns its stock (143, 142, 143). A paid order goes through processing, shipped and delivered in the panel, and the customer sees it |
| Others | Review (waits for staff), return request, contact form, search with and without a result, wishlist. Stock alert: ask and cancel |
| Panel | Every screen of the menu and one record of each, as admin and as employee, at 1440 and 390 px: no refused page, nothing wider than the screen |
| Storefront look | 19 pages at 768 and 390 px, signed in: no error, nothing wider than the screen |
| Browser tests of the storefront | 53 of 53. They found that an old image answered 500 while the CMS was down, because the license read expired the stored pages; repaired |
| Speed on a slow phone, largest picture, against the shop before the new look | Home 3.2 s (3.6), listing 3.0 (3.1), product 3.0 (3.2), cart 2.7 (2.7), article 2.7 (2.6). The first text of the home page is slower: 2.5 s (2.2). No page moves while it loads |
| All checks of `AGENTS.md`, `build:ci` | Exit 0. Unit and integration tests: 3,751 pass, 3 skipped, none fails |
| Migration `20261231_195911_courier_zones` | Up, down and up again |
| After the demo parity: a purchase in the browser at 390 px | Product sheet, cart, sign-in modal, a customer without a name, address, two steps, stand-in gateway, success card, dashboard. By script the same order went on to processing, shipped and delivered |
| After the demo parity: 13 overlays and member pages beside the demo at 390 and 1280 px | The same places, sizes and colours; only the content differs |
| After the demo parity: cancelling, a return request, a review of the home page, the contact form | Sent in the browser at 1280 px and found in the database. The review waits for staff |
| After the demo parity: all checks, 3,003 unit and integration tests, 52 browser tests | All pass, 3 skipped. They found four faults, all repaired: the first visit of the listing after a deploy wrote an error, the product page jumped 4 px, the counter had English names for a screen reader, and closing the filters lost the focus |
| Lists as files, browser at 1440 and 390 px on a production build | Models downloaded, two prices changed, preview, saved, found in the record of the import. A word in place of a price stopped the file at its row. An employee gets 403 for orders and customers. 1,000 new models took 4 s, 1,000 changed prices 7 s |

The stock alert appears only while SMS and its event «موجود شد» are on in the panel. That is by design: without SMS nobody would be told.

## Known limits

- The license service is built but runs nowhere yet. The grace period starts again with each start of `web`, and a suspended page answers 200.
- A customer does not see the state of a refund; the panel does.
- The free-shipping amount also covers the fee of a ring.
- The Neshan map over the ring fields is a task on the owner's machine: [ROADMAP.md](../ROADMAP.md). The fields work without it. No request to Neshan, Zibal or an SMS provider ever ran here, because the network of the cloud blocks them.
- JSON fields of the panel load their editor from `cdn.jsdelivr.net`. Where that host is blocked, those fields of the payment and SMS records stay empty.
- Three texts of libraries are English in the panel: «Copy URL» on a picture, «Replace» on a payment method, «Revoke API key» on a service account.

## Decisions of the owner

- Rial or Toman: the shop shows Toman, the gateway gets Rial.
- The point of the shop, the rings and their fees. The courier starts switched off until they are set.
- Whether «دخانیات» may be sold online.
- The moment an online order is entered in the warehouse software.
- Legal texts, return period, contact details and trust badges.

## For the template

Repairs that help every shop, to be moved by patch: `realVisit()` in `apps/web/src/shared/lib`, a seed courier that starts switched off, the hero pictures visible from the first paint, and `scripts/stack` with its stand-in gateway.
