# Handover — the cloud session of 2026-12-31

This records what the cloud session built on `feat/mro-storefront-n773de`, what it verified by running, what it did not, and what is left for the owner. It covers this session's changes; the shop's wider launch readiness stays in [LAUNCH-CHECKLIST.md](./LAUNCH-CHECKLIST.md).

## What was built

1. **Remote license kill-switch** (`apps/web/src/modules/license`). A central server returns one signed verdict: `-1` shows a suspended page, `0` is normal, `> 0` adds that many ms of render latency. Refreshed on every cache purge and on a poll, never on the per-visitor render path; the layout reads a stored state with no clock, so cached pages stay static. Off by default (`LICENSE_ENFORCE=off`), so dev, test and CI are untouched.
2. **Courier delivery zones, and shipping reduced to one shop.** The courier (`پیک`) is priced by concentric rings around the shop: a shop point and rings, each a radius and a flat fee; the fee of the smallest ring that covers the address point is charged, and the courier is not offered beyond the rings. The shop now offers only in-city courier and shop pickup; the other carriers are gone from the panel and the seed. The full provider tuple stays in the type system for older order snapshots and the lifecycle. The legacy city and province fields are hidden.

## Verified by running, this session

- **License:** 19 unit tests; an end-to-end run over real HTTP with a real ed25519 key (`0 → normal`, `-1 → suspend`, `250 → delay`, 7 h stale `→ degrade`, 80 h stale `→ suspend`, a forged key `→ rejected`); a rig measurement showing the public pages are not slower with enforcement off.
- **Courier zones — logic:** haversine, ring selection, fee and availability unit-tested in `packages/schema`.
- **Courier zones — checkout, end to end on the running stack (browser):** an address point inside the 3 km ring is offered the courier at its 40,000 fee; an address beyond the 7 km ring is told «به این نشانی ارسال نداریم» and offered only pickup. Also asserted at the integration layer (`order-placement.operations.integration.test.ts`) through the real resolve and preview against the database.
- **Courier zones — panel:** the courier form's «محدوده‌های پیک روی نقشه» section renders the shop point and the rings (radius + fee), confirmed on the running panel.
- **Public pages on the new build:** home, shop, product and magazine answer 200 with no page errors.
- **Whole branch:** `check-types`, `lint`, `check-workspace-boundaries`, `check-cycles`, `check-payload-schema-coverage`, `check-nexload-adoption`, `check-doctrine-names`, `check-design-tokens`, `brand:check` and `build:ci` all exit 0; unit and integration tests pass — schema, contracts, api, web and cms.
- **Migration** `20261231_195911_courier_zones` applies on an empty database and on the seeded local database.

## Not done, and why

- **The Neshan map-drawing widget** for the courier zones is not built: `api.neshan.org` and the map CDN are blocked in the cloud and no key is set. The zone fields are hand-editable and fully working; the widget is a local owner task — see [ROADMAP.md](../ROADMAP.md).
- **Phases 4, 6 and the broader phase-7 module smoke** of the original plan are not finished here; the shipping and checkout parts they touch were covered by the checks above.

## Open owner decisions

- Rial versus Toman (the shop shows Toman, the gateway gets Rial).
- The courier zones themselves: the shop point, the rings and their fees.
- Whether to turn pickup on (it needs a counter and the «آماده تحویل» message), and whether «دخانیات» may be sold online.
- The moment an online order is entered in the warehouse software (the stock sync depends on it).
- Legal texts, return period, contact details and trust badges.
