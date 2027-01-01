# A local shop for looking, comparing and measuring

Bash scripts for work on the look of the storefront and for smoke tests. They touch only local servers, write only to
`.stack/` (ignored by Git) and to `apps/*/.env.mro` (ignored too), and print no secret. They need Node, pnpm, Bun, OpenSSL,
Python 3 and `psql`.

`STACK_PG` is the PostgreSQL server, `postgres://postgres:postgres@127.0.0.1:5432` when not set. The scripts create **and
drop** databases on it, so it must belong to this machine alone.

| Script | What it does |
| --- | --- |
| `env.sh [database]` | Writes `apps/*/.env.mro` with new secrets |
| `shop.sh <database> [level]` | Drops, migrates and seeds a database; the level is `demo` when not given |
| `stack.sh up\|down <part…>` | Starts and stops `cmsdev` or `cms`, `api`, `webdev` or `web`, `media`, `demo` |
| `cms-env.sh <database> <command…>` | A command in `apps/cms` with that environment |
| `checks.sh [build]` | Every check and all unit tests; `build` adds `pnpm build:ci` |
| `web-tests.sh`, `app-tests.sh api\|cms <files…>` | Unit tests of one app |
| `rig.sh <name\|-> [e2e] [repository]` | Speed of a build, then the browser tests |
| `shot.cjs`, `pair.cjs` | Pictures of pages, and pictures side by side |
| `member.mjs`, `buy.mjs` | A signed-in customer as a browser state; a purchase through the sandbox of Zibal |
| `zibal.mjs` | A stand-in for the gateway, for a machine that cannot reach Zibal: `stack.sh up apitest` in place of `api`, then `BUY_END=paid BUY_STAFF=1 node … buy.mjs`; `BUY_METHOD=pickup` buys without an address |

```bash
bash scripts/stack/env.sh mro_look
bash scripts/stack/shop.sh mro_look
bash scripts/stack/stack.sh up cmsdev api webdev media
FULL=1 node scripts/stack/shot.cjs .stack/now http://localhost:3000 390,768,1440 home=/ shop=/shop
bash scripts/stack/stack.sh down cmsdev api webdev media
```

`shot.cjs` prints errors of the page and a page that is wider than the screen. `STEPS=$PWD/scripts/stack/steps/shop.cjs`
opens the menu, the search or the address first; the names of the pages choose the step. `STATE=<file>` is the browser state
that `member.mjs` wrote:

```bash
psql "$STACK_PG/mro_look" -Atc "select v.id || ':' || v.product_id from product_variants v join products p on p.id = v.product_id where v.active and v.stock_quantity > 5 and p.status = 'published' order by v.id limit 40" > .stack/rows.txt
node scripts/stack/member.mjs .stack/member.json .stack/rows.txt
```

The code of every sign-in is `111111` while `CMS_TEST_OTP_ENABLED=true`. `buy.mjs` leaves the machine: it opens the sandbox
of Zibal, where no money moves. It needs `CMS_SEED_ADMIN_PASSWORD` from `apps/cms/.env.mro`.
