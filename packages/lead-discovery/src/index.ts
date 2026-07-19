import type { DiscoveryResult, Lead } from "@acquire/shared";
import type { ScraperOptions, ScraperResult } from "./scrapers/base";
import { searchGoogleMaps } from "./scrapers/google-maps";
import { searchYelp } from "./scrapers/yelp";
import { searchYellowPages } from "./scrapers/yellowpages";
import { searchBBB } from "./scrapers/bbb";
import { searchChamberOfCommerce } from "./scrapers/chamber-of-commerce";

export type { ScraperOptions, ScraperResult } from "./scrapers/base";
export * from "./scrapers";

/**
 * LeadDiscoveryService — the autonomous customer acquisition engine.
 *
 * Orchestrates multi-source lead discovery. Each source scraper runs
 * independently and returns typed lead data that can be consumed with
 * or without a database connection.
 */
export class LeadDiscoveryService {
  /**
   * Search Google Maps for businesses matching the query in the given location.
   */
  async searchGoogleMaps(
    query: string,
    location: string,
    limit?: number
  ): Promise<DiscoveryResult> {
    const result = await searchGoogleMaps({
      industry: query,
      location,
      limit,
    });
    return toDiscoveryResult(result, query, location);
  }

  /**
   * Search Yelp for businesses matching the query in the given location.
   */
  async searchYelp(
    query: string,
    location: string,
    limit?: number
  ): Promise<DiscoveryResult> {
    const result = await searchYelp({
      industry: query,
      location,
      limit,
    });
    return toDiscoveryResult(result, query, location);
  }

  /**
   * Search Yellow Pages for businesses in a category/location.
   */
  async searchYellowPages(
    category: string,
    location: string,
    limit?: number
  ): Promise<DiscoveryResult> {
    const result = await searchYellowPages({
      industry: category,
      location,
      limit,
    });
    return toDiscoveryResult(result, category, location);
  }

  /**
   * Search the Better Business Bureau (BBB) for businesses.
   */
  async searchBBB(
    category: string,
    location: string,
    limit?: number
  ): Promise<DiscoveryResult> {
    const result = await searchBBB({
      industry: category,
      location,
      limit,
    });
    return toDiscoveryResult(result, category, location);
  }

  /**
   * Search Chamber of Commerce directory for businesses.
   */
  async searchChamberOfCommerce(
    location: string,
    limit?: number
  ): Promise<DiscoveryResult> {
    const result = await searchChamberOfCommerce({
      industry: "business",
      location,
      limit,
    });
    return toDiscoveryResult(result, "business", location);
  }

  /**
   * Run all available scrapers and merge results, removing duplicates
   * by business name + phone number.
   */
  async searchAll(
    query: string,
    location: string,
    limit?: number
  ): Promise<DiscoveryResult> {
    const perSourceLimit = Math.min(limit ?? 25, 50);
    const sources: Array<{
      name: string;
      fn: (opts: ScraperOptions) => Promise<ScraperResult>;
    }> = [
      { name: "google_maps", fn: searchGoogleMaps },
      { name: "yelp", fn: searchYelp },
      { name: "yellowpages", fn: searchYellowPages },
      { name: "bbb", fn: searchBBB },
    ];

    const allLeads: Partial<Lead>[] = [];
    const seen = new Set<string>();
    const errors: string[] = [];

    // Run scrapers sequentially to respect rate limits
    for (const source of sources) {
      try {
        const result = await source.fn({
          industry: query,
          location,
          limit: perSourceLimit,
        });
        errors.push(...result.errors);

        for (const lead of result.leads) {
          // Dedupe by business_name + phone
          const key = `${lead.business_name || ""}::${lead.phone || ""}`;
          if (!seen.has(key)) {
            seen.add(key);
            allLeads.push(lead);
          }
        }
      } catch (err) {
        errors.push(`${source.name}: ${(err as Error).message}`);
      }
    }

    return {
      leads: allLeads.slice(0, limit ?? 50) as Lead[],
      source: "google_maps", // primary source marker
      query,
      location,
      total_found: allLeads.length,
    };
  }

  /**
   * Enrich a lead with additional data from its website.
   * Phase 2 opportunity analysis — checks website existence, title, etc.
   */
  async enrichLead(lead: Lead): Promise<Lead> {
    if (!lead.website) return lead;

    try {
      const resp = await fetch(lead.website, {
        signal: AbortSignal.timeout(10_000),
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; AcquireBot/1.0; +https://acquire.ai)",
        },
      });

      lead.website_exists = resp.ok;

      if (resp.ok) {
        const html = await resp.text();

        // Extract page title
        const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        if (titleMatch && !lead.business_description) {
          lead.business_description = titleMatch[1].trim();
        }

        // Detect CMS
        if (html.includes("wp-content")) lead.notes = appendNote(lead.notes, "CMS: WordPress");
        else if (html.includes("squarespace")) lead.notes = appendNote(lead.notes, "CMS: Squarespace");
        else if (html.includes("shopify")) lead.notes = appendNote(lead.notes, "CMS: Shopify");
        else if (html.includes("wix")) lead.notes = appendNote(lead.notes, "CMS: Wix");
        else if (html.includes("weebly")) lead.notes = appendNote(lead.notes, "CMS: Weebly");

        // Check for analytics
        if (html.includes("gtag") || html.includes("analytics.js") || html.includes("gtm")) {
          lead.has_analytics = true;
        }

        // Check for schema markup
        if (html.includes("application/ld+json") || html.includes("itemscope")) {
          lead.has_schema_markup = true;
        }

        // Check mobile responsiveness
        if (html.includes('viewport') && html.includes('responsive')) {
          lead.mobile_responsive = true;
        }

        // Count potential broken links (a rough estimate)
        // We can't actually check them without more requests, but note interest
      }
    } catch {
      lead.website_exists = false;
    }

    return lead;
  }
}

/** Convert a ScraperResult to the shared DiscoveryResult format. */
function toDiscoveryResult(
  result: ScraperResult,
  query: string,
  location: string
): DiscoveryResult {
  return {
    leads: result.leads as Lead[],
    source: result.source,
    query,
    location,
    total_found: result.totalFound,
  };
}

function appendNote(existing: string | undefined, note: string): string {
  return existing ? `${existing} | ${note}` : note;
}
