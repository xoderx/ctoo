// ── Chamber of Commerce (chamberofcommerce.com) scraper ──
//
// Uses fetch — chamberofcommerce.com is largely server-rendered.
// Searches by location, extracts: business_name, phone, address, website.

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

const SOURCE = "manual" as const;
const SOURCE_KEY = "chamber-of-commerce";

function buildSearchUrl(location: string): string {
  const loc = encodeURIComponent(location.toLowerCase().replace(/\s+/g, "-"));
  return `https://www.chamberofcommerce.com/business-directory/${loc}`;
}

function extractLeadsFromHtml(
  html: string,
  limit: number
): Partial<Lead>[] {
  const leads: Partial<Lead>[] = [];
  const seen = new Set<string>();

  // Chamber of Commerce listing patterns
  // Look for business cards — they're often in <div> with class containing "listing" or "business"
  const cardRe =
    /<div[^>]*class="[^"]*(?:listing|business-card|result|search-result)[^"]*"[^>]*>([\s\S]*?)(?=<div[^>]*class="[^"]*(?:listing|business-card|result|search-result)|$)/gi;

  const blocks = html.match(cardRe) ?? [];

  for (const block of blocks) {
    if (leads.length >= limit) break;

    // Business name — usually in an <a> or <h2>/<h3>
    let name = "";
    const nameLinkMatch = block.match(
      /<a[^>]*class="[^"]*(?:business-name|name|title)[^"]*"[^>]*>([\s\S]*?)<\/a>/i
    );
    if (nameLinkMatch) {
      name = sanitizeText(nameLinkMatch[1].replace(/<[^>]*>/g, ""));
    }
    if (!name) {
      const hnMatch = block.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/i);
      if (hnMatch) {
        name = sanitizeText(hnMatch[1].replace(/<[^>]*>/g, ""));
      }
    }
    if (!name || seen.has(name)) continue;
    seen.add(name);

    // Phone
    let phone = "";
    const phoneMatch = block.match(
      /(?:tel:|phone[^>]*>|href="tel:)([\s\S]*?)(?:<|"|$)/i
    );
    if (phoneMatch) {
      phone = sanitizeText(phoneMatch[1].replace(/<[^>]*>/g, ""));
    }
    // Alternate: plain phone regex
    if (!phone) {
      const phoneRe = /(\d{3}[-.\s]?\d{3}[-.\s]?\d{4})/;
      const plainPhone = block.match(phoneRe);
      if (plainPhone) phone = plainPhone[1];
    }

    // Address
    let address = "";
    const addrMatch = block.match(
      /<[^>]*class="[^"]*(?:address|location|street)[^"]*"[^>]*>([\s\S]*?)<\/[^>]+>/i
    );
    if (addrMatch) {
      address = sanitizeText(addrMatch[1].replace(/<[^>]*>/g, ""));
    }
    if (!address) {
      const addrPattern = block.match(
        /(\d+\s+\w+\s+(?:Street|St|Avenue|Ave|Road|Rd|Blvd|Drive|Dr|Lane|Ln|Way|Ct|Court|Plaza|Pkwy|Highway|Hwy|Loop|Trail)\b[^<>]*)/i
      );
      if (addrPattern) address = addrPattern[1];
    }

    // Website
    let website = "";
    const webMatch = block.match(
      /<a[^>]*href="(https?:\/\/[^"]*)"[^>]*>(?:visit\s*website|website|www\.|[^<]*\.(?:com|org|net|biz|io))/i
    );
    if (webMatch) {
      website = webMatch[1];
    }
    if (!website) {
      const webDataMatch = block.match(
        /data-website="([^"]*)"|data-url="([^"]*website[^"]*)"/
      );
      if (webDataMatch) {
        website = webDataMatch[1] || webDataMatch[2] || "";
      }
    }

    const lead: Partial<Lead> = {
      source: "manual",
      status: "discovered",
      business_name: name,
      phone: phone || undefined,
      address: address || undefined,
      website: website || undefined,
    };

    const loc = parseLocation(lead.address);
    if (loc.city) lead.city = loc.city;
    if (loc.state) lead.state = loc.state;
    if (loc.zip) lead.zip = loc.zip;

    leads.push(lead);
  }

  return leads;
}

export async function searchChamberOfCommerce(
  opts: ScraperOptions
): Promise<ScraperResult> {
  const result = emptyResult(SOURCE);
  const limit = Math.min(opts.limit ?? 25, 50);

  await rateLimit(SOURCE_KEY);

  const url = buildSearchUrl(opts.location);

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

    const parts = opts.location.split(",").map((s) => s.trim());
    for (const lead of leads) {
      lead.industry = opts.industry;
      if (!lead.city && parts[0]) lead.city = parts[0];
      if (!lead.state && parts[1]) lead.state = parts[1];
    }

    result.leads = leads;
    result.totalFound = leads.length;
  } catch (err) {
    result.errors.push(
      `Chamber of Commerce error: ${(err as Error).message}`
    );
  }

  return result;
}
