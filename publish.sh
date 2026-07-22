#!/usr/bin/env bash
# ── Acquire Platform Publish ──
# Builds the landing page + dashboard and starts the combined production server
# on port 3000. Safe to re-run — frees the port before binding.
set -euo pipefail
cd "$(dirname "$0")"

umask 002

# ── 1. Build the landing page ──
echo "=== Building landing page ==="
cd /home/team/shared/site
bun install --frozen-lockfile 2>/dev/null || bun install
bun run build

# ── 2. Build the Acquire dashboard ──
echo "=== Building Acquire dashboard ==="
cd /home/team/shared/ctoo
bun install --frozen-lockfile 2>/dev/null || bun install
cd packages/dashboard
bun run build

# ── 3. Start Next.js in background ──
echo "=== Starting Next.js on port 3001 ==="
# Kill any existing Next.js process on 3001
lsof -t -iTCP:3001 -sTCP:LISTEN 2>/dev/null | xargs -r kill 2>/dev/null || true
setsid nohup bun run start > /tmp/acquire-nextjs.log 2>&1 < /dev/null &

# Wait for Next.js to be ready
for _ in $(seq 1 60); do
  if curl -sf -o /dev/null http://127.0.0.1:3001/app 2>/dev/null; then
    echo "Next.js ready on port 3001"
    break
  fi
  sleep 0.5
done

# ── 4. Start production server on port 3000 ──
echo "=== Starting production server on port 3000 ==="
cd /home/team/shared/ctoo
setsid nohup bun run production-server.ts > /tmp/acquire-server.log 2>&1 < /dev/null &

# Wait for production server to respond
for _ in $(seq 1 50); do
  if curl -sf -o /dev/null http://localhost:3000/api/health 2>/dev/null; then
    echo ""
    echo "=== Acquire published! ==="
    echo "  Landing:   http://localhost:3000/"
    echo "  Dashboard: http://localhost:3000/app"
    echo "  Health:    http://localhost:3000/api/health"
    exit 0
  fi
  sleep 0.2
done

echo "warning: published, but server not responding — check /tmp/acquire-server.log" >&2
exit 1
