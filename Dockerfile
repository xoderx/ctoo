# ── Acquire Platform Dockerfile ──
# Multi-stage build: builds both the landing page and dashboard, then serves
# them from a single Bun production image on port 3000.

# ── Stage 1: Build landing page ──
FROM oven/bun:1 AS landing-builder
WORKDIR /build/site
COPY site/package.json site/bun.lock ./
RUN bun install --frozen-lockfile
COPY site/ ./
RUN bun run build

# ── Stage 2: Build dashboard ──
FROM oven/bun:1 AS dashboard-builder
WORKDIR /build/ctoo
COPY package.json bun.lock ./
COPY packages/shared/package.json packages/shared/
COPY packages/crm/package.json packages/crm/
COPY packages/lead-discovery/package.json packages/lead-discovery/
COPY packages/dashboard/package.json packages/dashboard/
RUN bun install --frozen-lockfile
COPY packages/ packages/
RUN cd packages/dashboard && bun run build

# ── Stage 3: Production runtime ──
FROM oven/bun:1-slim AS runtime
WORKDIR /app

# Copy landing page dist
COPY --from=landing-builder /build/site/dist /app/landing/dist

# Copy dashboard build output and dependencies
COPY --from=dashboard-builder /build/ctoo/node_modules /app/ctoo/node_modules
COPY --from=dashboard-builder /build/ctoo/packages /app/ctoo/packages
COPY --from=dashboard-builder /build/ctoo/package.json /app/ctoo/

# Copy production server
COPY production-server.ts /app/ctoo/

ENV LANDING_DIST=/app/landing/dist/client
ENV LANDING_SSR_PATH=/app/landing/dist/server/server.js
ENV NEXT_PORT=3001

# Start script
COPY docker-entrypoint.sh /app/
RUN chmod +x /app/docker-entrypoint.sh

EXPOSE 3000
CMD ["/app/docker-entrypoint.sh"]
