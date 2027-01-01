# The license service

`apps/license` keeps the license state of each shop and answers a shop with a signed verdict. It serves one purpose: to
follow up the payment of the software license. The contract with a shop says that the service may be slowed or suspended
when it is not paid; use these states only within that contract.

```text
shop (apps/web, every 5 minutes) -- POST /verdict { nonce, shopId } --> apps/license (server of the vendor)
                                 <-- { payload, signature } ------------
vendor -- /admin/* with the admin token --> apps/license
```

What it can do to a shop: nothing, a delay on the personal pages, or a notice in place of the storefront. It never
reaches the CMS, the API, the database or an order, and it receives no data of a customer: a question holds the id of the
shop and a random number. Any state can be taken back, and the shop follows within 5 minutes.

## Where it runs

Only on the server of the vendor. The image `ghcr.io/<repository>/license` is built like the other apps, and nothing in a
deployment of a shop pulls it: `pnpm env:audit` fails when the service or one of its secrets stands in
`docker-compose.prod.yml` or in an environment example of another app.

1. Make the secrets on that server and keep a copy in the password manager of the vendor. With a lost key every shop
   needs a new `LICENSE_PUBLIC_KEY`.

   ```bash
   openssl rand -hex 32                                                   # LICENSE_ADMIN_TOKEN
   openssl genpkey -algorithm ed25519                                     # LICENSE_SIGNING_PRIVATE_KEY, three lines
   ```

   Write the private key into the environment as it is, in double quotes: `LICENSE_SIGNING_PRIVATE_KEY="-----BEGIN …"`.
   One line with `\n` for the line breaks works too.
2. Start it from `apps/license/docker-compose.example.yml`, or as an application in Dokploy with a volume on `/data`,
   behind a domain with TLS. Health: `/health/liveness` and `/health/readiness`.
3. The line `app.lifecycle.started` of the log shows `publicKey`. It is no secret. From the private key on the clipboard
   of a Mac: `pbpaste | openssl pkey -pubout -outform DER | tail -c 32 | base64`.
4. Back up `/data/license.sqlite`: the shops and their whole history.

| Variable | Meaning |
| --- | --- |
| `LICENSE_ADMIN_TOKEN` | At least 32 characters. Opens `/admin/*` |
| `LICENSE_SIGNING_PRIVATE_KEY` | PEM of an ed25519 key; line breaks may be written as `\n` |
| `LICENSE_DATABASE_PATH` | `/data/license.sqlite` in the image |
| `PORT` | `3010` |

## In Dokploy

An **Application** in a project of its own, on the server of the vendor:

| Setting | Value |
| --- | --- |
| Source | Docker image `ghcr.io/<owner>/<repository>/license:latest` |
| Environment | `LICENSE_ADMIN_TOKEN`, `LICENSE_SIGNING_PRIVATE_KEY` |
| Volume mount | volume `license_data`, mount path `/data` |
| Domain | port `3010`, HTTPS |
| Replicas | `1` |
| Update config and rollback config, Order | `Stop first`: two containers must not write into one SQLite file |
| Health check | none: the image has its own |
| Resources | memory limit 192 MB, reservation 64 MB; CPU limit 0.25 |
| Volume backup | `license_data`, every night, "Stop service during backup" on |

A new image comes only with a deployment by hand, which is right for this service.

## See and change a state

```bash
URL=https://license.example.com; AUTH="Authorization: Bearer $LICENSE_ADMIN_TOKEN"
curl -s -H "$AUTH" $URL/admin/shops                                       # every shop, its state, when it last asked
curl -s -H "$AUTH" $URL/admin/shops/<id>                                  # one shop with its history
curl -s -H "$AUTH" -d '{"name":"mro24"}' $URL/admin/shops                 # add a shop; the answer holds its id
curl -s -H "$AUTH" -d '{"state":{"status":"slow","delayMs":1500},"reason":"قسط دی پرداخت نشد"}' $URL/admin/shops/<id>/state
curl -s -H "$AUTH" -d '{"state":{"status":"suspended"},"reason":"دو ماه بدون پرداخت"}'           $URL/admin/shops/<id>/state
curl -s -H "$AUTH" -d '{"state":{"status":"active"},"reason":"تسویه شد"}'                        $URL/admin/shops/<id>/state
```

A reason is required. Every change is kept with its time and reason; the file refuses to change or delete such a line,
and there is no way to delete a shop. `delayMs` is 1 to 10000. A `lastAskedAt` older than some minutes means that the
shop does not reach the service.

## Connect a shop

Set on the `web` service of the shop, then start it again:

```text
LICENSE_ENFORCE=on
LICENSE_CENTRAL_URL=https://license.example.com/verdict
LICENSE_SHOP_ID=<id of the shop>
LICENSE_PUBLIC_KEY=<publicKey of the log>
```

The shop accepts an answer only when the signature is right, the shop is itself, the nonce is the one it has just sent
and the end (one hour after the answer) has not passed. It logs each refused answer (`web.license.verdict_rejected`) and
each change of its state (`web.license.state_changed`, with `isConfirmed: false` when the cause is silence and not a
decision).

**An outage of the service reaches the shops that pay too.** After 6 hours without a valid answer a shop becomes slow (2
seconds on personal pages), after 72 hours it is suspended. Watch `/health/readiness` from outside. For a longer outage set
`LICENSE_ENFORCE=off` or a longer `LICENSE_HARD_GRACE_MS` on the shops.

## A new key

Make a new key, start the service with it and set the new `LICENSE_PUBLIC_KEY` on every shop within 6 hours. Until then
the shops refuse the answers and keep their last state.
