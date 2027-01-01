#!/usr/bin/env bash
# web-tests.sh: the unit tests of apps/web in three parts at the same time. Prints the numbers and what failed.
source "$(dirname "$0")/lib.sh"; cd "$ROOT/apps/web" || exit 1; logs="$WORK/logs"
rest=(); for folder in src/modules/*/ src/shared/; do case $folder in */catalog/|*/carts/|*/checkout/|*/account/|*/orders/) ;; *) rest+=("./$folder");; esac; done
bun test ./src/modules/catalog/ ./src/modules/carts/ > "$logs/web-1.log" 2>&1 &
bun test ./src/modules/checkout/ ./src/modules/account/ ./src/modules/orders/ > "$logs/web-2.log" 2>&1 &
bun test "${rest[@]}" ./test/ ./cache-handler.test.ts > "$logs/web-3.log" 2>&1 &
wait
for part in 1 2 3; do grep -E '^ *[0-9]+ (pass|fail|error)|^Ran' "$logs/web-$part.log" | tr '\n' ' '; echo; grep -hE '^\(fail\)|error:' -A4 "$logs/web-$part.log" | head -40; done
