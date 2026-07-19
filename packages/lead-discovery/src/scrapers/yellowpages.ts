// ── Yellow Pages (yellowpages.com) scraper ──
//
// Uses fetch — yellowpages.com is mostly server-rendered HTML.
// Extracts: business_name, phone, address, website from search result cards.

import type { Lead } from "@acquire/shared";
import {
  ScraperOptions,
  ScraperResult,
  emptyResult,
  rateLimit,
  nextUserAgent,
  sanitizeText,
  parseLocation,
} from "./base";

const SOURCE = "manual" as const; // yellowpages isn't in the LeadSource enum, use "manual"
const SOURCE_KEY = "yellowpages";

function buildSearchUrl(category: string, location: string): string {
  const q = encodeURIComponent(category);
  const loc = encodeURIComponent(location);
  return `https://www.yellowpages.com/search?search_terms=${q}&geo_location_terms=${loc}`;
}

/** Simple HTML extraction without a full parser — regex-based for lightweight use. */
function extractLeadsFromHtml(
  html: string,
  limit: number
): Partial<Lead>[] {
  const leads: Partial<Lead>[] = [];

  // yellowpages.com wraps each result in a div with class "result" or similar
  // Use a regex to split into result blocks
  const resultBlockRe =
    /<div[^>]*class="[^"]*result[^"]*"[^>]*>([\s\S]*?)(?=<div[^>]*class="[^"]*result[^"]*"|$)/gi;

  const blocks = html.match(resultBlockRe) ?? [];

  for (const block of blocks) {
    if (leads.length >= limit) break;

    // Business name
    const nameMatch = block.match(
      /<a[^>]*class="[^"]*business-name[^"]*"[^>]*>([\s\S]*?)<\/a>/i
    );
    const businessName = nameMatch
      ? sanitizeText(nameMatch[1].replace(/<[^>]*>/g, ""))
      : "";

    if (!businessName) continue;

    // Phone
    const phoneMatch = block.match(
      /<div[^>]*class="[^"]*phone[^"]*"[^>]*>([\s\S]*?)<\/div>/i
    );
    const phone = phoneMatch
      ? sanitizeText(phoneMatch[1].replace(/<[^>]*>/g, ""))
      : "";

    // Address
    const addrMatch = block.match(
      /<div[^>]*class="[^"]*address[^"]*"[^>]*>([\s\S]*?)<\/div>/i
    );
    const address = addrMatch
      ? sanitizeText(addrMatch[1].replace(/<[^>]*>/g, ""))
      : "";

    // Street + locality fallback
    if (!address) {
      const streetMatch = block.match(
        /<span[^>]*class="[^"]*street-address[^"]*"[^>]*>([\s\S]*?)<\/span>/i
      );
      const localityMatch = block.match(
        /<span[^>]*class="[^"]*locality[^"]*"[^>]*>([\s\S]*?)<\/span>/i
      );
      const street = streetMatch
        ? sanitizeText(streetMatch[1].replace(/<[^>]*>/g, ""))
        : "";
      const locality = localityMatch
        ? sanitizeText(localityMatch[1].replace(/<[^>]*>/g, ""))
        : "";
      if (street || locality) {
        // address will be built from street/locality below
      }
    }

    // Website (tracked link)
    const websiteMatch = block.match(
      /<a[^>]*class="[^"]*track-visit-website[^"]*"[^>]*href="([^"]*)"[^>]*>/i
    );
    const website = websiteMatch ? websiteMatch[1] : "";

    // Also try data-analytics attribute for website
    let website2 = "";
    const websiteDataMatch = block.match(
      /data-analytics='[^']*"websiteUrl":"([^"]*)"[^']*'/i
    );
    if (websiteDataMatch) website2 = websiteDataMatch[1];

    const finalWebsite = website || website2 || "";

    const lead: Partial<Lead> = {
      source: "manual",
      status: "discovered",
      business_name: businessName,
      phone: phone || undefined,
      address: address || undefined,
      website: finalWebsite || undefined,
    };

    const loc = parseLocation(lead.address);
    if (loc.city) lead.city = loc.city;
    if (loc.state) lead.state = loc.state;
    if (loc.zip) lead.zip = loc.zip;

    leads.push(lead);
  }

  return leads;
}

export async function searchYellowPages(
  opts: ScraperOptions
): Promise<ScraperResult> {
  const result = emptyResult(SOURCE);
  const limit = Math.min(opts.limit ?? 25, 50);

  await rateLimit(SOURCE_KEY);

  const url = buildSearchUrl(opts.industry, opts.location);

  try {
    const resp = await fetch(url, {
      headers: {
        "User-Agent": nextUserAgent(),
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      redirect: "follow",
    });

    if (!resp.ok) {
      result.errors.push(`HTTP ${resp.status}: ${resp.statusText}`);
      return result;
    }

    const html = await resp.text();
    const leads = extractLeadsFromHtml(html, limit);

    // Enrich with location from opts
    const parts = opts.location.split(",").map((s) => s.trim());
    for (const lead of leads) {
      lead.industry = opts.industry;
      if (!lead.city && parts[0]) lead.city = parts[0];
      if (!lead.state && parts[1]) lead.state = parts[1];
    }

    result.leads = leads;
    result.totalFound = leads.length;
  } catch (err) {
    result.errors.push(`Yellow Pages error: ${(err as Error).message}`);
  }

  return result;
}
