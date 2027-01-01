#!/usr/bin/env bash
# shop.sh <database> [essential|catalog|demo]: drops the database, migrates it and seeds it. A minute or two.
set -euo pipefail; source "$(dirname "$0")/lib.sh"
empty_database "$1"
"$STACK/cms-env.sh" "$1" pnpm migrate > "$WORK/logs/migrate.log" 2>&1
"$STACK/cms-env.sh" "$1" pnpm seed "${2:-demo}" > "$WORK/logs/seed.log" 2>&1
psql -At "$PG/$1" -c "select count(*) || ' products' from products"
