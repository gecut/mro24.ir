# Backup and restore

What the shop cannot make again stands in three places. The search index is not one of them: it is rebuilt ([meilisearch.md](./meilisearch.md)).

| What | Where | Holds |
| --- | --- | --- |
| Database | the PostgreSQL service | orders, customers, products, settings, sealed credentials |
| Pictures | volume `<STACK_NAME>_cms_media` | photos of products, slides, articles |
| Private files | volume `<STACK_NAME>_cms_private` | photos that customers sent with a return, and the files that staff [brought in](DATA-EXCHANGE.md) |

Keep three more things in a password manager, never beside the backup: the environment variables, the private seal key (`NEXLOAD_SEAL_PRIVATE_KEY`) and `PAYLOAD_SECRET`. Without the seal key the stored credentials of SMS and payment cannot be opened again and have to be entered anew.

A backup holds names, phone numbers and addresses of customers. Store it encrypted, outside the server, where only the owner reaches it.

## Make a backup

In Dokploy the scheduled backups of the database and of the two volumes do this ([DOKPLOY.md](./DOKPLOY.md)). By hand, on the server, with `STACK_NAME` as in the environment of the shop. The database has no public port, so run `pg_dump` and `pg_restore` where `DATABASE_URL` is reachable, such as in the PostgreSQL container.

Database first, then the files. A picture that comes in between is then in the files without a row, which does no harm; the other order can leave a row without its picture.

```bash
umask 077
day=$(date -u +%Y%m%dT%H%M%SZ); mkdir -p "/srv/backup/$day"; cd "/srv/backup/$day"
pg_dump --format=custom --no-owner --no-privileges --file=shop.dump "$DATABASE_URL"
for volume in "${STACK_NAME}_cms_media" "${STACK_NAME}_cms_private"; do
  docker run --rm -v "$volume":/data:ro -v "$PWD":/backup alpine tar -czf "/backup/$volume.tar.gz" -C /data .
done
sha256sum shop.dump *.tar.gz > SHA256SUMS
```

`pg_dump` must not be older than the server. It reads one consistent state while the shop sells, so nothing has to stop.

Do it every night, and once by hand before every release and before a real run of the warehouse command. Keep 7 days, 4 weeks and 6 months. A backup that nobody restored is a hope: restore one into an empty database every month.

## Restore

1. Stop `web`, `api` and `cms`, so nothing writes.
2. Check the files: `sha256sum -c SHA256SUMS`.
3. Create an empty database and fill it. Do not restore over the old one; keep that until the shop runs again.

   ```bash
   createdb --maintenance-db="$ADMIN_URL" shop_restored
   pg_restore --exit-on-error --no-owner --no-privileges --single-transaction --dbname="$RESTORED_URL" shop.dump
   ```

4. Empty the two volumes and unpack the files. The CMS runs as uid 1001 and writes into both.

   ```bash
   for volume in "${STACK_NAME}_cms_media" "${STACK_NAME}_cms_private"; do
     docker run --rm -v "$volume":/data -v "$PWD":/backup:ro alpine sh -c "tar -xzf /backup/$volume.tar.gz -C /data && chown -R 1001:1001 /data"
   done
   ```

5. Point `DATABASE_URL` at the restored database and start the image that made the backup. A newer image first runs its migrations (`cms-migration`); an older one may not know the schema.
6. Start `cms`, `api`, then `web`: the storefront fills its pages again by itself. Rebuild the search.
7. Look: the last order in the panel, one product with its picture, a sign-in, and the readiness address of each service ([HEALTH-AND-INVALIDATION.md](./HEALTH-AND-INVALIDATION.md)).

What came in after the backup is missing: ask the payment gateway for the payments since then and compare them with the orders.

## Proof

2026-12-31, PostgreSQL 16, on a disposable database with the seed `demo`: dump, new database and restore as above. The 85 tables held the same 1,849 rows, the schema was the same, the number of the next order went on from the same place, and the pictures were the same 1,518 files. The commands for the volumes were run with `tar` alone, because that machine had no Docker: try them once on the server.
