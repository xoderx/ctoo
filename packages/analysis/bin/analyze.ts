#!/usr/bin/env bun
/**
 * CLI for the Opportunity Analysis engine.
 *
 * Usage:
 *   bun run analyze --lead-id lead-1              # analyze a specific lead from inline test data
 *   bun run analyze --all                         # analyze built-in test leads
 *   bun run analyze --file ./leads.json           # analyze leads from a JSON file
 *   bun run analyze --file ./leads.json --lead-id lead-1  # analyze one lead from file
 */

import { OpportunityAnalyzer } from "../src/index";
import type { Lead } from "@acquire/shared";

// ── Built-in test leads for CLI use ──

const TEST_LEADS: Lead[] = [
  {
    id: "lead-cli-001",
    organization_id: "org-cli",
    business_name: "QuickFix Plumbing",
    industry: "Plumbing",
    phone: "(555) 100-2000",
    address: "100 Main St",
    city: "Springfield",
    state: "IL",
    zip: "62701",
    country: "US",
    website: "https://quickfixplumbing.com",
    reviews_rating: 4.2,
    reviews_count: 87,
    business_description: "Residential plumbing repairs and installations.",
    years_in_business: 26,
    website_exists: true,
    website_age_days: 1825,
    website_speed_score: 62,
    accessibility_score: 45,
    seo_score: 38,
    security_score: 55,
    mobile_responsive: false,
    broken_links_count: 4,
    has_schema_markup: false,
    has_analytics: true,
    google_business_optimized: false,
    social_activity_score: 32,
    review_quality_score: 78,
    status: "discovered",
    source: "google_maps",
    created_at: "2026-07-10T08:15:00Z",
    updated_at: "2026-07-10T08:15:00Z",
  },
  {
    id: "lead-cli-002",
    organization_id: "org-cli",
    business_name: "Metro HVAC",
    industry: "HVAC",
    phone: "(555) 200-3000",
    address: "200 Oak Ave",
    city: "Chicago",
    state: "IL",
    zip: "60611",
    country: "US",
    reviews_rating: 4.0,
    reviews_count: 112,
    business_description: "Heating and cooling services.",
    years_in_business: 20,
    website_exists: false,
    status: "discovered",
    source: "bbb",
    created_at: "2026-07-13T07:30:00Z",
    updated_at: "2026-07-13T07:30:00Z",
  },
  {
    id: "lead-cli-003",
    organization_id: "org-cli",
    business_name: "Sunrise Dental",
    industry: "Dentistry",
    phone: "(555) 300-4000",
    address: "300 Park Blvd",
    city: "Austin",
    state: "TX",
    zip: "78701",
    country: "US",
    website: "https://sunrisedental.com",
    google_business_url: "https://maps.google.com/?cid=1002",
    yelp_url: "https://yelp.com/biz/sunrise-dental",
    reviews_rating: 4.8,
    reviews_count: 234,
    business_description: "Family and cosmetic dentistry.",
    years_in_business: 8,
    website_exists: true,
    website_age_days: 1100,
    website_speed_score: 71,
    accessibility_score: 68,
    seo_score: 52,
    security_score: 80,
    mobile_responsive: true,
    broken_links_count: 1,
    has_schema_markup: true,
    has_analytics: true,
    google_business_optimized: true,
    social_activity_score: 65,
    review_quality_score: 92,
    status: "contacted",
    source: "google_maps",
    created_at: "2026-07-09T14:30:00Z",
    updated_at: "2026-07-11T09:20:00Z",
  },
];

function parseArgs(): { leadId?: string; all?: boolean; file?: string } {
  const args = process.argv.slice(2);
  const result: { leadId?: string; all?: boolean; file?: string } = {};

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--lead-id" && i + 1 < args.length) {
      result.leadId = args[++i];
    } else if (args[i] === "--all") {
      result.all = true;
    } else if (args[i] === "--file" && i + 1 < args.length) {
      result.file = args[++i];
    }
  }

  return result;
}

async function loadLeads(filePath: string): Promise<Lead[]> {
  const file = Bun.file(filePath);
  const raw = await file.text();
  const data = JSON.parse(raw);
  if (Array.isArray(data)) return data;
  if (data.leads && Array.isArray(data.leads)) return data.leads;
  if (data.data && Array.isArray(data.data)) return data.data;
  throw new Error(`Cannot parse leads from ${filePath}: expected array, or {leads: [...]}, or {data: [...]}`);
}

async function main() {
  const args = parseArgs();

  if (!args.leadId && !args.all && !args.file) {
    console.error("Usage: bun run analyze --lead-id <id> | --all | --file <path> [--lead-id <id>]");
    process.exit(1);
  }

  const analyzer = new OpportunityAnalyzer();
  let leads: Lead[];

  if (args.file) {
    leads = await loadLeads(args.file);
  } else {
    leads = TEST_LEADS;
  }

  if (args.leadId) {
    const lead = leads.find((l) => l.id === args.leadId);
    if (!lead) {
      console.error(`Lead not found: ${args.leadId}`);
      process.exit(1);
    }
    const analysis = analyzer.analyze(lead);
    console.log(JSON.stringify({ leadId: lead.id, businessName: lead.business_name, analysis }, null, 2));
  } else {
    const results = analyzer.analyzeAll(leads);
    console.log(JSON.stringify({ count: results.length, results }, null, 2));
  }
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
