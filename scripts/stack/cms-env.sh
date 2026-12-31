#!/usr/bin/env bash
# cms-env.sh <database> <command…>: runs a command in apps/cms with apps/cms/.env.mro and this database. Prints no value.
source "$(dirname "$0")/lib.sh"; cd "$ROOT/apps/cms" || exit 1
set -a; source .env.mro >/dev/null; set +a
export DATABASE_URL="$PG/$1" TEST_DATABASE_URL="$PG/$1" NODE_ENV="${RUN_ENV:-development}"; shift
exec "$@"
