# Roadmap

What to work on next in this shop. The entries stand in the order of their use. **(owner)** marks what needs the owner or something only they reach; everything else an agent can take. An entry leaves this file when it is done. The storefront itself is being built with [its plan](superpowers/plans/2026-12-31-mro-storefront.md); what that plan leaves for later comes here at its end.

## After the first test

- **(owner)** Decide whether the customer sees the state of a refund, as one line in the invoice of the order.

## Courier zones: the Neshan map widget (owner, local)

The courier delivery zones work (phase 9 of the plan) shipped the data model, the fee and availability logic, the checkout integration and the hand-editable panel fields (shop point + rings + fees). The visual Neshan map widget over those fields — set the shop point by clicking, draw and drag the concentric rings — was not built in the cloud, because `api.neshan.org` and the Neshan map CDN are blocked there and no key is set.

- **(owner)** Build and verify the widget locally, with `NESHAN_WEB_KEY` set, over the `courierZones` group on the courier shipping method (`apps/cms`). Reuse the storefront's loader pattern (`apps/web/src/modules/account/_neshan-map.adapter.client.ts`). It must degrade to the existing fields when the key is missing or the map fails, like the checkout map. The fields it writes are `courierZones.originLat`, `courierZones.originLng` and the `courierZones.rings` array (each `radiusKm` + `feeAmount`).
