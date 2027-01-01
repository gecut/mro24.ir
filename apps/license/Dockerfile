# The license service of the vendor. Run it on the server of the vendor only, never beside a shop.
# CI passes the ghcr.io mirrors of these images (see .github/workflows/mirror-base-images.yml), so a
# build does not depend on Docker Hub's anonymous pull limit. Local builds use Docker Hub.
ARG NODE_IMAGE=node:24.24.0-alpine
ARG BUN_IMAGE=oven/bun:1.4.5-slim
FROM ${NODE_IMAGE} AS base

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.26.0 --activate

# --- Prune Monorepo ---
FROM base AS prepare

RUN pnpm add -g turbo@2.11.13

COPY . .

RUN turbo prune license --docker

# --- Install Dependencies ---
FROM base AS dependencies

COPY --from=prepare /app/out/json/ .
COPY --from=prepare /app/out/pnpm-lock.yaml ./pnpm-lock.yaml

RUN pnpm install --frozen-lockfile

COPY --from=prepare /app/out/full/ .

# --- Bun Builder ---
FROM ${BUN_IMAGE} AS builder

WORKDIR /app

COPY --from=dependencies /app/ .

RUN bun build apps/license/src/index.ts --outdir dist --target bun --format esm --splitting --minify

# --- Runtime ---
FROM ${BUN_IMAGE} AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3010
ENV HOSTNAME=0.0.0.0

COPY --from=builder --chown=bun:bun /app/dist/ ./

# The SQLite file of the shops. Mount a volume here: without it every new container starts without shops.
ENV LICENSE_DATABASE_PATH=/data/license.sqlite
RUN mkdir /data && chown bun:bun /data
VOLUME /data

USER bun

EXPOSE 3010

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD bun -e "fetch('http://127.0.0.1:' + (process.env.PORT || '3010') + '/health/liveness').then((r) => { if (!r.ok) process.exit(1); }).catch(() => process.exit(1));"

CMD ["bun", "/app/index.js"]
