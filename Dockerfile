# syntax=docker/dockerfile:1.7
#
# Boldstone server images. One file, two images:
#   --target api   the API: orders, payments, admin, sign-in and the background jobs
#   --target web   the website (Next.js standalone server)
# deploy/deploy.sh builds both on the server, in the right order. See deploy/README.md.

FROM node:24-slim AS base
# openssl: Prisma's migration engine needs it.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
  NPM_CONFIG_UPDATE_NOTIFIER=false

# ── Dependencies for every workspace. Cached until a package.json or the lockfile changes.
FROM base AS deps
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
# Install scripts off (the shared package's "prepare" needs its source, copied later),
# then run the few install scripts that matter: Prisma's engines, esbuild, msgpackr.
RUN npm ci --ignore-scripts --no-audit --no-fund \
  && npm rebuild @prisma/engines esbuild msgpackr-extract

# ── Shared package: types, prices, rules
FROM deps AS shared
COPY packages/shared packages/shared
RUN npm run build -w @boldstone/shared

# ── API: compile the app and the command-line scripts (staff:add, import:catalog, …)
FROM shared AS api-build
COPY apps/api apps/api
WORKDIR /app/apps/api
RUN npx prisma generate \
  && npx nest build \
  && npx tsc -p tsconfig.scripts.json

FROM base AS api
ENV NODE_ENV=production
# Amazon's certificates, so the connection to the Lightsail database can be verified.
ADD --chmod=644 https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem /etc/ssl/certs/rds-global-bundle.pem
COPY --from=api-build /app/package.json ./
COPY --from=api-build /app/node_modules node_modules
COPY --from=api-build /app/packages/shared packages/shared
COPY --from=api-build /app/apps/api apps/api
WORKDIR /app/apps/api
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]

# ── Website. The build reads the live catalogue from the API (BUILD_API_URL), so the pages
# it saves already show the real coffees. DATA_SOURCE=api: never fall back to sample data.
FROM shared AS web-build
ARG BUILD_API_URL=http://127.0.0.1:4000/api/v1
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID=
ARG NEXT_PUBLIC_ALLOW_INDEXING=false
ARG NEXT_PUBLIC_SHOW_SAMPLE_BADGES=false
ENV API_URL=$BUILD_API_URL \
  DATA_SOURCE=api \
  NEXT_OUTPUT=standalone \
  NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=$NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY \
  NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID \
  NEXT_PUBLIC_ALLOW_INDEXING=$NEXT_PUBLIC_ALLOW_INDEXING \
  NEXT_PUBLIC_SHOW_SAMPLE_BADGES=$NEXT_PUBLIC_SHOW_SAMPLE_BADGES
COPY apps/web apps/web
RUN npm run build -w @boldstone/web

FROM base AS web
ENV NODE_ENV=production \
  PORT=3000 \
  HOSTNAME=0.0.0.0 \
  DATA_SOURCE=api
# Owned by "node": the server rewrites cached pages as coffees and stock change.
COPY --from=web-build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=web-build --chown=node:node /app/apps/web/.next/static apps/web/.next/static
COPY --from=web-build --chown=node:node /app/apps/web/public apps/web/public
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
