#!/usr/bin/env bash
# checks.sh [build]: every check of AGENTS.md section 7 and all unit tests, in two groups at the same time. Prints what
# failed and the number of tests; the logs are in .stack/logs/checks.
source "$(dirname "$0")/lib.sh"; cd "$ROOT" || exit 1; out="$WORK/logs/checks"; mkdir -p "$out"; : > "$out/summary.txt"; test_env
run() { local name=$1 start=$SECONDS; shift; ( "$@" ) > "$out/$name.log" 2>&1; echo "$name exit=$? $((SECONDS-start))s" >> "$out/summary.txt"; }
tests() { cd "$1" && bun test; }
cms_tests() { empty_database ci_test; export DATABASE_URL="$PG/ci_test" TEST_DATABASE_URL="$PG/ci_test"; cd apps/cms && bun test; }
( run check-types pnpm check-types; run lint pnpm lint ) &
( for check in env:check env:audit check-workspace-boundaries check-cycles check-payload-schema-coverage check-nexload-adoption check-doctrine-names check-design-tokens brand:check; do run "${check/:/-}" pnpm "$check"; done
  run assets-check pnpm --filter web assets:check
  for folder in packages/schema packages/contracts packages/map packages/observability apps/api apps/license apps/web; do run "test-${folder/\//-}" tests "$folder"; done
  run test-apps-cms cms_tests ) &
wait
[ "${1:-}" = build ] && run build-ci pnpm build:ci
grep -v "exit=0" "$out/summary.txt" || echo "every check exit=0"
for log in "$out"/test-*.log; do echo "$(basename "$log" .log) $(grep -E '^ *[0-9]+ (pass|fail|skip)' "$log" | tr -d '\n')"; done; echo "total ${SECONDS}s"
