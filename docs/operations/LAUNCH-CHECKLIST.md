# Launch list of the shop

What stands between this repository and the first real order, in the order of the work. **(owner)** marks a decision or an account that only the owner has. How a step is done stands in the linked document; here stands that it is needed and how you see that it is done.

## 1. Decisions of the owner

| Question | Why it is open | Until then |
| --- | --- | --- |
| Do the prices stand in Toman or in Rial? | The shop shows Toman and the gateway gets Rial ([rules](../architecture/CURRENCY-AND-PRICING.md)) | Toman |
| Where does the courier deliver, and for how much? | The courier is priced by concentric zones around the shop: a shop point and rings, each a radius and a flat fee. The seed leaves the courier switched off, because it has no area | Nothing can be delivered. Turn it on with rings, or with cities and one price |
| When is an online order entered in the warehouse program? | The stock sync is right only when it is entered at the shipping ([why](./WAREHOUSE.md#stock)) | At the shipping |
| May «دخانیات» be sold online? | A question of law | Drafts, without a category |
| Legal texts, return period, contact details, trust badges | Nobody else can state them | The legal pages answer "not found" |

## 2. Accounts and keys (owner)

- [ ] Server with Docker Engine 25 or newer, PostgreSQL 18, a domain for the shop, the API, the panel and the pictures, each with TLS.
- [ ] Kavenegar account with credit, and **every template of [SMS.md](./SMS.md#11-templates) approved under its name**.
- [ ] Zibal merchant, with the domain of the callback and the address of the server registered there ([PAYMENTS.md](./PAYMENTS.md#4-operator-setup)).
- [ ] Neshan: a web key for the map (`NESHAN_WEB_KEY`, the same one for the storefront and the panel, limited to both domains, with access to «تایل نقشه - کیت توسعه maplibre» only) — anybody can read this key in the browser, so the list of domains is what protects it — and a server key for the address of a point (`NESHAN_API_KEY`). Without the web key customers write the address by hand and can set no point, so the panel refuses courier rings: the courier then goes by cities at one price. An address that was saved without a point needs one before a courier with rings serves it.
- [x] The font: the shop uses Peyda. Its nine files are in the repository and the pages load 400, 700, 800 and 900 ([README](../../apps/web/src/styles/fonts/README.md)).

## 3. Environment

- [ ] Every variable that `docker-compose.prod.yml` marks as required, with new secrets of at least 32 characters, different for each name.
- [ ] `SITE_URL`, `PUBLIC_WEB_URL`, `PAYMENT_CALLBACK_URL` and `PAYMENT_RESULT_URL` are `https` addresses of the shop, and `API_ALLOWED_ORIGINS` names the shop only. The code of the SMS fills itself in on Android only on the host that stands in the `otp` template: `https://mro24.ir` ([SMS.md](./SMS.md#11-templates)).
- [ ] `API_TRUSTED_PROXY_HEADER` names the header that the proxy sets. A wrong one gives every visitor the same rate limit, or lets each choose its own.
- [ ] `CMS_TEST_OTP_ENABLED` and `CMS_TEST_ENVIRONMENT` are unset.
- [ ] **One instance of the API.** The rate limits live in its memory: with two, every limit counts double.
- [ ] The secrets and the seal key are in a password manager.

## 4. First start

- [ ] PostgreSQL, Meilisearch and the compose service in Dokploy, in this order: [DOKPLOY.md](./DOKPLOY.md).
- [ ] Empty database, migration, `seed essential`, first admin account at once: [V2-RELEASE.md](./V2-RELEASE.md). Not `catalog`: it is sample content.
- [ ] Service account for the API with its four scopes. Without it the cart answers with an error.
- [ ] SMS provider, payment method, admin phones and the switches of the events in the panel. New switches start off.
- [ ] The courier's zones on the courier method: the shop point, and the rings with each radius and flat fee (the seed leaves the courier off). Rings need `NESHAN_WEB_KEY`; set the point with a click on the map of that page, add the rings and drag each one to its radius, or type the numbers. Without the key name cities and one price instead.
- [ ] In «محتوای سایت»: slides and the sentence of the band, questions, contact details, terms and privacy. In the settings: return rules and trust badges. An empty text hides its part of the site.

## 5. Goods

- [ ] `warehouse` without `--write`, and somebody reads the report. Then `--write`, then `--sync-stock --exported-at …` ([WAREHOUSE.md](./WAREHOUSE.md)).
- [ ] The rows that the report names: bad barcodes, price gaps, proposed brands.
- [ ] Photos, then publish. A product without a photo works and shows a neutral picture.
- [ ] Search key and one full rebuild ([meilisearch.md](./meilisearch.md)).

## 6. Test on the server

- [ ] A sign-in with a real SMS, one order of a small sum with a real card, its message, all steps in the panel, and its refund.
- [ ] A payment that is cancelled at the gateway: the order waits, and the same order can be paid again.
- [ ] The site from a phone on a mobile network, the map, and an address outside the area.
- [ ] A changed price in the panel reaches the page in seconds.
- [ ] **(owner)** Five looks on an iPhone with iOS 26 or newer: at the top of the home page it is white below the bar of Safari and no footer shows; after a scroll the page is seen through the bar; the black bar at the bottom stands completely above the bar of Safari, with that bar large and small; a sheet that opens and closes leaves no colour in the bar of Safari; installed on the home screen, the black bar is clear of the home indicator.
- [ ] **(owner)** The product sheet and the menu on an iPhone and on a mid-range Android, five times each: they move smoothly, and the blur behind them comes with the sheet.
- [ ] The liveness and readiness addresses of each service are in the monitoring ([HEALTH-AND-INVALIDATION.md](./HEALTH-AND-INVALIDATION.md)).

## 7. Backup and way back

- [ ] The nightly backup runs, leaves the server, and one was restored: [BACKUP.md](./BACKUP.md).
- [ ] The tag of the running images is written down before every release. Way back: start that tag again. If the release brought a migration that the old image does not know, restore the backup of before the release as well.

## 8. Day one

- [ ] Somebody watches the start page of the panel: waiting orders, failed messages, payments that need a look.
- [ ] Staff know that only an admin cancels a paid order, and that a review shows only after they approve it.
