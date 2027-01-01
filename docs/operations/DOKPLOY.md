# Set up the shop in Dokploy

Checked against the documentation and the source of Dokploy v0.32.3 on 2027-01-01, not yet on a server. Create the parts in the order of this page: the compose file needs the addresses of the database and of the search.

| Part                                        | Type in Dokploy                         | Why                                                                  |
| ------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------- |
| PostgreSQL                                  | Database                                | Scheduled `pg_dump` to S3 and restore from the panel                 |
| Meilisearch                                 | Application                             | A deployment of new code never touches it                            |
| `cms-migration`, `cms`, `api`, `web`, `cdn` | Compose, from `docker-compose.prod.yml` | They start in an order and share the volume of the pictures          |
| The license service                         | Application on the server of the vendor | Never on the server of a shop: [LICENSE.md](./LICENSE.md#in-dokploy) |

`<shop>` below is the short name of the shop, for example `mro24`.

Everything stays on `dokploy-network`, the default. Every project of the server can therefore open a connection to the database and the search, and only their passwords stop it: make them as long as this page says, and give neither a public port.

## 1. PostgreSQL

Create a **Database**, type PostgreSQL:

| Field          | Value                                                                                |
| -------------- | ------------------------------------------------------------------------------------ |
| Name           | `postgres`                                                                           |
| Service name   | `<shop>-postgres`. Dokploy adds a random ending; the result is the internal host     |
| Database, User | `shop`, `shop`                                                                       |
| Password       | `openssl rand -hex 32`. Only letters and digits, because it stands inside an address |
| Docker image   | `postgres:18-alpine3.25`. CI tests the shop with the same image                      |

Then, before the first deployment:

- **Resources**: memory limit 768 MB, reservation 256 MB; CPU limit 1, reservation 0.1; SHM 128 MB.
- **External port**: leave it empty.
- **Environment**: `POSTGRES_INITDB_ARGS=--locale-provider=icu --icu-locale=fa-IR`. It works only on the first start. Without it an Alpine image sorts by character code, and brands with پ, چ, ژ, ک, گ or ی come after all others.
- Deploy. Copy the **internal** connection URL: it is `DATABASE_URL`.

Add a backup at once: an S3 destination outside the server, every night, for the database `shop`. A restore from the panel replaces what stands in the target database. Files are a second backup: [section 5](#5-after-the-first-start).

"Rebuild database" in the danger zone deletes all data.

Minor updates: deploy again with the image pulled anew. Keep the Alpine version in the tag: another one can bring another ICU, and then text indexes need `REINDEX`. A new major version (19) does not start on the old files: make a new Database, restore the dump into it, and change `DATABASE_URL`.

## 2. Meilisearch

Create an **Application** with the service name `<shop>-meilisearch`:

| Setting                                  | Value                                                                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Source                                   | Docker image `getmeili/meilisearch:v1.60.2`                                                                              |
| Autodeploy                               | off                                                                                                                      |
| Volume mount                             | volume `<shop>_meili_data`, mount path `/meili_data`                                                                     |
| Domain, ports                            | none                                                                                                                     |
| Replicas                                 | `1`                                                                                                                      |
| Update config and rollback config, Order | `Stop first`. The default starts the new container beside the old one, and two processes must never write into one index |
| Health check, Test                       | `CMD-SHELL`, `curl -fsS http://127.0.0.1:7700/health \|\| exit 1`                                                        |
| Health check, times                      | interval 30, timeout 5, start period 20, retries 3                                                                       |
| Stop grace period                        | 30                                                                                                                       |
| Resources                                | memory limit 384 MB, reservation 96 MB; CPU limit 0.75, reservation 0.05                                                 |

Environment:

```text
MEILI_ENV=production
MEILI_MASTER_KEY=<openssl rand -hex 32>
MEILI_NO_ANALYTICS=true
MEILI_MAX_INDEXING_MEMORY=192Mb
MEILI_MAX_INDEXING_THREADS=1
```

An update that changes the version: stop the application, delete the volume, deploy the new image and make the key again. The CMS builds the index anew.

Deploy, then make the key of the CMS in the terminal of this container: [meilisearch.md](./meilisearch.md#2-create-the-scoped-key-one-time). `MEILISEARCH_URL` is `http://<full service name>:7700`.

## 3. The shop

Create a **Compose** service, type Docker Compose (not Stack):

| Setting                      | Value                                                                                                 |
| ---------------------------- | ----------------------------------------------------------------------------------------------------- |
| Source                       | this repository, branch `main`, compose path `./docker-compose.prod.yml`                              |
| Autodeploy                   | off. A push would deploy before its images exist; GitHub Actions asks for the deployment when they do |
| Create .env file             | on                                                                                                    |
| Pull latest images on deploy | off. The file itself pulls only what comes from this repository                                       |
| Networks                     | nothing: the file names its networks                                                                  |

Environment: the `.env.example` of the root, filled in as [NEW-SHOP.md](./NEW-SHOP.md#8-addresses-and-secrets) says, with these:

```text
STACK_NAME=<shop>
DATABASE_URL=<internal URL of section 1>
MEILISEARCH_URL=http://<full service name of section 2>:7700
MEILISEARCH_API_KEY=<key of section 2>
```

Never change `STACK_NAME` later: the shop would start with empty volumes.

Domains, each with HTTPS:

| Service | Port | Address                           |
| ------- | ---- | --------------------------------- |
| `web`   | 3000 | the shop, the host of `SITE_URL`  |
| `api`   | 3002 | the host of `NEXT_PUBLIC_API_URL` |
| `cms`   | 3001 | the panel                         |
| `cdn`   | 80   | the host of `CDN_URL`             |

When the images on ghcr.io are private, add the registry first (Settings, Registries): host `ghcr.io`, a GitHub token that may only read packages.

## 4. Deployment from GitHub

Create an API key in the profile settings of Dokploy and set three repository secrets:

| Secret               | Value                                                             |
| -------------------- | ----------------------------------------------------------------- |
| `DOKPLOY_URL`        | address of the Dokploy panel, `https://…`, without `/api`         |
| `DOKPLOY_API_KEY`    | the key                                                           |
| `DOKPLOY_COMPOSE_ID` | `composeId` of the shop: the last part of the address of its page |

After the images of `main` are published, the workflow calls `compose.deploy`. Without the three secrets it publishes and deploys nothing. The step is green when Dokploy took the order; whether the deployment worked stands in Dokploy.

## 5. After the first start

1. Follow [V2-RELEASE.md](./V2-RELEASE.md) from step 4. A command of the CMS runs in the terminal of its container, for example `pnpm --filter cms seed essential`.
2. **Volume backups** of the compose service, every night after the database: `<shop>_cms_media` and `<shop>_cms_private`. Leave "Stop service during backup" off for both, or the shop stands still meanwhile. What else has to be kept: [BACKUP.md](./BACKUP.md).

## Run a command in a new container

For a command that needs a mounted folder, on the server:

```bash
cd /etc/dokploy/compose/<service name of the compose>/code
docker compose -p <service name of the compose> -f docker-compose.prod.yml run --rm cms <command>
```
