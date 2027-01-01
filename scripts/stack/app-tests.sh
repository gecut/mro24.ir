#!/usr/bin/env bash
# app-tests.sh api|cms <files…>: tests of one app with placeholders for its secrets. The CMS uses the database cms_dev,
# which RESET=1 empties first.
source "$(dirname "$0")/lib.sh"; app=$1; shift; cd "$ROOT/apps/$app" || exit 1; test_env
if [ "$app" = cms ]; then [ -n "${RESET:-}" ] && empty_database cms_dev; export DATABASE_URL="$PG/cms_dev" TEST_DATABASE_URL="$PG/cms_dev"; fi
exec bun test "$@"
