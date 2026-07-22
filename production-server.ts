// ── Acquire Production Server ──
// Combined server that serves:
//   1. Landing page (TanStack Start build) at /
//   2. Dashboard (Next.js) at /app/*
//   3. Health check at /api/health
//
// Architecture: This server binds to port 3000 and proxies /app/* requests to a
// Next.js instance running on port 3001. Everything else is served from the
// landing page's static dist (with SSR fallback).

import { join } from "node:path";

const PORT = 3000;
const HOST = "0.0.0.0";
const NEXT_PORT = 3001;
const LANDING_DIST = "/home/team/shared/site/dist/client";
const LANDING_SSR_PATH = "/home/team/shared/site/dist/server/server.js";
const VERSION = "1.0.0";

// ── Helpers ──

/** Log each request with method, path, status, and duration. */
function log(req: Request, status: number, durationMs: number): void {
  const { method } = req;
  const { pathname } = new URL(req.url);
  const ts = new Date().toISOString();
  console.log(`[${ts}] ${method} ${pathname} → ${status} (${durationMs}ms)`);
}

/** Forward a request to the Next.js server on the internal port. */
async function proxyToNext(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const targetUrl = `http://127.0.0.1:${NEXT_PORT}${url.pathname}${url.search}`;

  const headers = new Headers(req.headers);
  headers.set("host", `127.0.0.1:${NEXT_PORT}`);
  // Remove hop-by-hop headers that shouldn't be forwarded
  headers.delete("connection");
  headers.delete("keep-alive");
  headers.delete("transfer-encoding");

  const init: RequestInit = {
    method: req.method,
    headers,
    redirect: "manual",
  };

  // Only include body for methods that support it
  if (req.method !== "GET" && req.method !== "HEAD" && req.body) {
    init.body = req.body;
  }

  return fetch(targetUrl, init);
}

/** Free port 3000 regardless of which user owns the current listener. */
const freePortCmd =
  `for _ in $(seq 1 25); do ` +
  `pids=$(lsof -t -iTCP:${PORT} -sTCP:LISTEN 2>/dev/null || true); ` +
  `if [ -z "$pids" ]; then exit 0; fi; ` +
  `kill $pids 2>/dev/null || true; sleep 0.2; ` +
  `done`;

// ── Main ──

async function main(): Promise<void> {
  // Load landing page SSR handler (optional — static fallback works without it)
  let landingSSR: { fetch: (req: Request) => Response | Promise<Response> } | null =
    null;
  try {
    landingSSR = await import(LANDING_SSR_PATH);
    console.log("Landing page SSR handler loaded.");
  } catch {
    console.warn(
      "Landing page SSR handler not found at",
      LANDING_SSR_PATH,
      "— serving static files only."
    );
  }

  // Free the port, retrying on races with other publishers
  await Bun.$`sudo sh -c ${freePortCmd}`.quiet().nothrow();

  for (let attempt = 1; ; attempt++) {
    await Bun.$`sudo sh -c ${freePortCmd}`.quiet().nothrow();
    try {
      Bun.serve({
        port: PORT,
        hostname: HOST,
        async fetch(req) {
          const start = Date.now();
          const url = new URL(req.url);
          const { pathname } = url;
          let response: Response;

          try {
            // ── Health check ──
            if (pathname === "/api/health") {
              const dbConnected = !!(
                process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY
              );
              response = Response.json({
                status: "ok",
                version: VERSION,
                timestamp: new Date().toISOString(),
                db: dbConnected ? "connected" : "disconnected",
              });
            }
            // ── Dashboard (Next.js) ──
            else if (pathname.startsWith("/app")) {
              response = await proxyToNext(req);
            }
            // ── Landing page ──
            else {
              // Try static file first
              const staticPath =
                pathname === "/" ? "/index.html" : pathname;
              const file = Bun.file(join(LANDING_DIST, staticPath));
              if (await file.exists()) {
                response = new Response(file);
                // Set correct content type for common extensions
                if (staticPath.endsWith(".js")) {
                  response.headers.set(
                    "content-type",
                    "application/javascript; charset=utf-8"
                  );
                } else if (staticPath.endsWith(".css")) {
                  response.headers.set("content-type", "text/css; charset=utf-8");
                } else if (staticPath.endsWith(".html")) {
                  response.headers.set(
                    "content-type",
                    "text/html; charset=utf-8"
                  );
                }
              }
              // Fall back to SSR handler
              else if (landingSSR) {
                const handler = landingSSR.default || landingSSR;
                response = await handler.fetch(req);
              }
              // 404
              else {
                response = new Response("Not Found", { status: 404 });
              }
            }
          } catch (err) {
            console.error("Request error:", err);
            response = new Response("Internal Server Error", { status: 500 });
          }

          const duration = Date.now() - start;
          log(req, response.status, duration);
          return response;
        },
      });

      console.log(
        `Acquire v${VERSION} serving on http://${HOST}:${PORT}`
      );
      console.log(`  Landing:  http://${HOST}:${PORT}/`);
      console.log(`  Dashboard: http://${HOST}:${PORT}/app`);
      console.log(`  Health:   http://${HOST}:${PORT}/api/health`);
      break;
    } catch (err) {
      if (attempt >= 10) throw err;
      await Bun.sleep(200);
    }
  }
}

main();
