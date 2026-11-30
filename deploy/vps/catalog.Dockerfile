# syntax=docker/dockerfile:1
# Dr. Nona catalogue: full validated build, then a runtime image with only static output
# and the bundled same-origin proxy server. Build context: repository root.
ARG NODE_VERSION=22.23.1

FROM node:${NODE_VERSION}-bookworm-slim AS build
# git is required by the build provenance report (scripts/generate-build-report.mjs).
RUN apt-get update \
  && apt-get install -y --no-install-recommends git ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && git config --global --add safe.directory /app
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# SITE_URL is baked into canonical URLs, sitemap and robots; VITE_CRM_URL into the staff link.
ARG SITE_URL
ARG VITE_CRM_URL
ENV SITE_URL=${SITE_URL} \
  VITE_CRM_URL=${VITE_CRM_URL} \
  RELEASE_MODE=production
RUN test -n "$SITE_URL" || (echo "SITE_URL build argument is required" >&2 && exit 1)
RUN npm run build && npm run build:server

FROM node:${NODE_VERSION}-bookworm-slim AS runtime
ENV NODE_ENV=production \
  HOST=0.0.0.0 \
  PORT=4173 \
  CATALOG_ROOT=/app
WORKDIR /app
COPY --from=build --chown=node:node /app/vercel.json ./vercel.json
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/dist-server ./dist-server
COPY --from=build --chown=node:node /app/artifacts/reports ./build-report
USER node
EXPOSE 4173
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:4173/healthz').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "dist-server/catalog-server.mjs"]
