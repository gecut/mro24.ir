#!/usr/bin/env bash
# env.sh [database]: writes apps/*/.env.mro, new secrets for a local stack, never printed and ignored by Git.
set -euo pipefail; source "$(dirname "$0")/lib.sh"; cd "$ROOT"
umask 077
[ ! -e apps/cms/.env.mro ] || [ -n "${FORCE:-}" ] || { echo "apps/cms/.env.mro exists; FORCE=1 replaces all three files." >&2; exit 1; }
k() { openssl rand -hex 32; }
T=$(mktemp -d); openssl genpkey -algorithm X25519 -out $T/p.pem 2>/dev/null; PRIV=$(awk '{printf "%s\\n",$0}' $T/p.pem); PUB=$(openssl pkey -in $T/p.pem -pubout | awk '{printf "%s\\n",$0}'); rm -r $T
REV=$(k); ASSERT=$(k); PAY=$(k); SMS=$(k); SVC=$(k); SESS=$(k); PL=$(k); SEED=$(openssl rand -hex 12)
cat > apps/cms/.env.mro <<X
NODE_ENV=development
PORT=3001
CDN_URL=http://localhost:3003
CMS_HEALTHCHECK_TOKEN=$(k)
CMS_SEED_ADMIN_PASSWORD=$SEED
CMS_SEED_SERVICE_API_KEY=$SVC
CMS_TEST_ENVIRONMENT=true
CMS_TEST_OTP_ENABLED=true
CUSTOMER_ASSERTION_SECRET=$ASSERT
DATABASE_URL=$PG/${1:-mro_look}
NEXLOAD_SEAL_PUBLIC_KEY="$PUB"
PAYLOAD_SECRET=$PL
PAYMENT_SERVICE_TOKEN=$PAY
SITE_URL=http://localhost:3000
SMS_SERVICE_TOKEN=$SMS
WEB_URL=http://localhost:3000
WEB_REVALIDATION_SECRET=$REV
MEILISEARCH_URL=
MEILISEARCH_API_KEY=
X
cat > apps/api/.env.mro <<X
NODE_ENV=development
PORT=3002
HOSTNAME=127.0.0.1
API_ALLOWED_ORIGINS=http://localhost:3000
API_HEALTHCHECK_TOKEN=$(k)
API_SESSION_SECRET=$SESS
API_TRUSTED_PROXY_HEADER=
CMS_SERVICE_AUTHORIZATION="service-accounts API-Key $SVC"
CMS_URL=http://localhost:3001
CUSTOMER_ASSERTION_SECRET=$ASSERT
PAYMENT_CALLBACK_URL=http://localhost:3002/rpc/payments/callback/zibal
PAYMENT_RESULT_URL=http://localhost:3002/rpc/payments/result
PAYMENT_SERVICE_TOKEN=$PAY
NEXLOAD_SEAL_PRIVATE_KEY="$PRIV"
PUBLIC_WEB_URL=http://localhost:3000
SESSION_COOKIE_DOMAIN=
SMS_SERVICE_TOKEN=$SMS
X
cat > apps/web/.env.mro <<X
PORT=3000
CMS_URL=http://localhost:3001
API_INTERNAL_URL=http://localhost:3002/rpc
SITE_URL=http://localhost:3000
WEB_HEALTHCHECK_TOKEN=$(k)
WEB_REVALIDATION_SECRET=$REV
WEB_WARM_UP=on
NEXT_PUBLIC_API_URL=http://localhost:3002/rpc
X
