#!/usr/bin/env bash
# rig.sh <name|-> [e2e] [repository]: measures the speed of a build under this name, then runs the browser tests.
# "Before" is measured on the same day from a worktree of the baseline commit (the plan names it), given as repository.
source "$(dirname "$0")/lib.sh"; cd "${3:-$ROOT}" || exit 1; out="$WORK/logs/rig-$1"; mkdir -p "$out"; : > "$out/summary.txt"
export RIG_DATABASE_URL="$PG/storefront_rig" NEXT_TELEMETRY_DISABLED=1
run() { local name=$1 start=$SECONDS code; shift; "$@" > "$out/$name.log" 2>&1; code=$?; echo "$name exit=$code $((SECONDS-start))s" | tee -a "$out/summary.txt"; return $code; }
run prepare pnpm --filter web rig prepare || exit 1
if [ "$1" != - ]; then
  run build pnpm --filter web rig build "$1" && run up pnpm --filter web rig up "$1" && run measure pnpm --filter web measure "--build=$1" "--out=$1"
  run down pnpm --filter web rig down
fi
if [ "${2:-}" = e2e ]; then
  run build-testing pnpm --filter web rig build testing && run up-testing pnpm --filter web rig up testing && run e2e pnpm --filter web e2e
  run down-testing pnpm --filter web rig down
fi
