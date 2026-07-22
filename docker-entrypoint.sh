#!/usr/bin/env bash
set -euo pipefail

echo "=== Starting Next.js on port ${NEXT_PORT:-3001} ==="
cd /app/ctoo/packages/dashboard
bun run start &
NEXT_PID=$!

# Wait for Next.js
for _ in $(seq 1 60); do
  if curl -sf -o /dev/null "http://127.0.0.1:${NEXT_PORT:-3001}/app" 2>/dev/null; then
    echo "Next.js ready"
    break
  fi
  sleep 0.5
done

echo "=== Starting Acquire production server on port 3000 ==="
cd /app/ctoo
exec bun run production-server.ts
