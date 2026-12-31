#!/usr/bin/env bash
# Shared by the scripts of this folder. README.md says what each one is for.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
STACK="$ROOT/scripts/stack"
WORK="${STACK_WORK:-$ROOT/.stack}"
# A server of PostgreSQL that belongs to this machine alone: the scripts create and drop databases on it.
PG="${STACK_PG:-postgres://postgres:postgres@127.0.0.1:5432}"
mkdir -p "$WORK/logs" "$WORK/run"

case "$PG" in *@127.0.0.1:*|*@localhost:*) ;; *) echo "STACK_PG must be a local server." >&2; exit 1;; esac

# Placeholders that the environment checks of the tests accept, and a key pair of this machine alone.
test_env() {
  [ -f "$WORK/seal.pem" ] || (umask 077; openssl genpkey -algorithm X25519 -out "$WORK/seal.pem" 2>/dev/null)
  NEXLOAD_SEAL_PRIVATE_KEY="$(cat "$WORK/seal.pem")"
  NEXLOAD_SEAL_PUBLIC_KEY="$(openssl pkey -in "$WORK/seal.pem" -pubout)"
  export NEXLOAD_SEAL_PRIVATE_KEY NEXLOAD_SEAL_PUBLIC_KEY NEXT_TELEMETRY_DISABLED=1
  export PAYLOAD_SECRET=test-only-placeholder-not-a-secret-0000 PAYMENT_SERVICE_TOKEN=test-only-placeholder-not-a-secret-0000
  export SMS_SERVICE_TOKEN=test-only-placeholder-not-a-secret-0000
}

# empty_database <name>
empty_database() { psql -q "$PG/postgres" -c "drop database if exists \"$1\" with (force)" -c "create database \"$1\"" 2>/dev/null; }
