#!/usr/bin/env bun
// ── Lead Discovery CLI ──
//
// Usage:
//   bun run discover --source google --industry "plumbers" --location "Austin, TX" --limit 25
//   bun run discover --source all --industry "dentists" --location "Miami, FL" --limit 50
//   bun run discover --source yelp --industry "coffee shops" --location "Seattle, WA"
//
// Prints results as JSON to stdout. When Supabase is connected, also saves to CRM.

import {
  searchGoogleMaps,
  searchYelp,
  searchYellowPages,
  searchBBB,
  searchChamberOfCommerce,
} from "../src/scrapers";
import type { ScraperOptions, ScraperResult } from "../src/scrapers/base";

// ── CLI argument parsing ──

interface CliArgs {
  source: string;
  industry: string;
  location: string;
  limit: number;
  enrich: boolean;
  help: boolean;
}

function parseArgs(): CliArgs {
  const args = process.argv.slice(2);
  const parsed: CliArgs = {
    source: "",
    industry: "",
    location: "",
    limit: 25,
    enrich: false,
    help: false,
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const next = args[i + 1];

    switch (arg) {
      case "--source":
        parsed.source = next?.toLowerCase() ?? "";
        i++;
        break;
      case "--industry":
        parsed.industry = next ?? "";
        i++;
        break;
      case "--location":
        parsed.location = next ?? "";
        i++;
        break;
      case "--limit":
        parsed.limit = parseInt(next ?? "25", 10) || 25;
        i++;
        break;
      case "--enrich":
        parsed.enrich = true;
        break;
      case "--help":
      case "-h":
        parsed.help = true;
        break;
    }
  }

  return parsed;
}

function printHelp(): void {
  console.log(`
Lead Discovery CLI — Acquire Platform
=====================================

Usage:
  bun run discover --source <source> --industry <keyword> --location <city, ST> [--limit N] [--enrich]

Sources:
  google          Google Maps / Google Business Profiles
  yelp            Yelp business search
  yellowpages     Yellow Pages directory
  bbb             Better Business Bureau
  chamber         Chamber of Commerce directory
  all             Run all sources and merge results

Options:
  --industry      Business category or keyword (e.g. "plumbers", "dentists")
  --location      City and state (e.g. "Austin, TX", "Miami, FL")
  --limit         Max results per source (default: 25, max: 50)
  --enrich        Attempt to extract additional data from lead websites
  --help, -h      Show this help

Examples:
  bun run discover --source google --industry "plumbers" --location "Austin, TX"
  bun run discover --source all --industry "dentists" --location "Miami, FL" --limit 50
  bun run discover --source yelp --industry "coffee shops" --location "Seattle, WA" --enrich
`);
}

// ── Main ──

async function main(): Promise<void> {
  const args = parseArgs();

  if (args.help) {
    printHelp();
    process.exit(0);
  }

  // Validate required args
  if (!args.source) {
    console.error("Error: --source is required. Use --help for usage.");
    process.exit(1);
  }
  if (!args.industry && args.source !== "chamber") {
    console.error("Error: --industry is required. Use --help for usage.");
    process.exit(1);
  }
  if (!args.location) {
    console.error("Error: --location is required. Use --help for usage.");
    process.exit(1);
  }

  const limit = Math.min(Math.max(args.limit, 1), 50);

  const opts: ScraperOptions = {
    industry: args.industry,
    location: args.location,
    limit,
  };

  console.error(
    `🔍 Searching ${args.source} for "${args.industry}" in ${args.location} (limit: ${limit})...`
  );

  let results: ScraperResult[] = [];

  try {
    switch (args.source) {
      case "google":
      case "google_maps":
        results = [await searchGoogleMaps(opts)];
        break;
      case "yelp":
        results = [await searchYelp(opts)];
        break;
      case "yellowpages":
        results = [await searchYellowPages(opts)];
        break;
      case "bbb":
        results = [await searchBBB(opts)];
        break;
      case "chamber":
      case "chamber-of-commerce":
        results = [await searchChamberOfCommerce(opts)];
        break;
      case "all": {
        const sources: Array<{
          name: string;
          fn: (o: ScraperOptions) => Promise<ScraperResult>;
        }> = [
          { name: "google_maps", fn: searchGoogleMaps },
          { name: "yelp", fn: searchYelp },
          { name: "yellowpages", fn: searchYellowPages },
          { name: "bbb", fn: searchBBB },
        ];

        for (const src of sources) {
          console.error(`  Running ${src.name}...`);
          try {
            const r = await src.fn(opts);
            results.push(r);
            console.error(`  ✅ ${src.name}: ${r.totalFound} leads found`);
          } catch (err) {
            console.error(`  ❌ ${src.name}: ${(err as Error).message}`);
            results.push({
              leads: [],
              source: src.name as any,
              totalFound: 0,
              errors: [(err as Error).message],
            });
          }
        }
        break;
      }
      default:
        console.error(
          `Unknown source: "${args.source}". Valid sources: google, yelp, yellowpages, bbb, chamber, all`
        );
        process.exit(1);
    }
  } catch (err) {
    console.error(`Fatal error: ${(err as Error).message}`);
    process.exit(1);
  }

  // Merged output
  const allLeads = results.flatMap((r) => r.leads);
  const allErrors = results.flatMap((r) => r.errors);
  const totalFound = results.reduce((sum, r) => sum + r.totalFound, 0);

  const output = {
    query: {
      source: args.source,
      industry: args.industry,
      location: args.location,
      limit,
    },
    summary: {
      total_leads: allLeads.length,
      total_found: totalFound,
      sources_queried: results.map((r) => r.source),
      errors: allErrors,
    },
    leads: allLeads,
  };

  // Print JSON to stdout
  console.log(JSON.stringify(output, null, 2));

  console.error(
    `\n✨ Done. ${allLeads.length} unique leads collected from ${results.length} source(s).`
  );
}

main().catch((err) => {
  console.error(`Unhandled error: ${(err as Error).message}`);
  process.exit(1);
});
