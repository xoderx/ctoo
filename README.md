# Acquire

**Autonomous Business Acquisition Platform.** Find businesses with weak or missing websites, auto-generate previews to demonstrate value, orchestrate multi-channel outreach, and close deals — without manual prospecting.

## Packages

| Package | Description |
|---------|-------------|
| `@acquire/shared` | Shared types, utilities, and Supabase client |
| `@acquire/lead-discovery` | Scraping & lead collection service (Phase 1) |
| `@acquire/crm` | Lead storage & pipeline management (Phase 1) |
| `@acquire/dashboard` | Next.js admin dashboard (the main UI) |

## Getting Started

```bash
# Install all workspace dependencies
bun install

# Start the dashboard in development mode (port 3001)
cd packages/dashboard && bun run dev
```

The dashboard will be available at **http://localhost:3001**.

## Environment Variables

Copy `.env.example` to `.env` (not yet available):

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
```

The app boots gracefully without these — Supabase-dependent features will simply be unavailable until configured.

## Architecture

```
ctoo/
  packages/
    shared/          # @acquire/shared — types, Supabase client
    lead-discovery/  # @acquire/lead-discovery — scraping & discovery
    crm/             # @acquire/crm — lead CRUD & pipeline
    dashboard/       # @acquire/dashboard — Next.js 15 UI
  supabase/
    migrations/      # Database migrations (empty — Phase 2+)
```

## License

Proprietary. All rights reserved.

## Status

🚧 Phase 1 — Platform scaffold complete. Core services and dashboard UI in place.
