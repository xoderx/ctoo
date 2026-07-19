// ── Google Maps / Google Business Profiles scraper ──
//
// Uses agent-browser (Playwright-based) for JS-rendered Google Maps search.
// Searches by industry keyword + location, scrolls results list, and extracts
// business profile data from the side panel cards.

import type { Lead } from "@acquire/shared";
import {
  ScraperOptions,
  ScraperResult,
  emptyResult,
  rateLimit,
  runBrowserCmd,
  sleepMs,
  sanitizeText,
  parseLocation,
} from "./base";

const SOURCE = "google_maps" as const;
const SOURCE_KEY = "google-maps";

function buildSearchUrl(industry: string, location: string): string {
  const query = encodeURIComponent(`${industry} ${location}`);
  return `https://www.google.com/maps/search/${query}`;
}

export async function searchGoogleMaps(
  opts: ScraperOptions
): Promise<ScraperResult> {
  const result = emptyResult(SOURCE);
  const limit = Math.min(opts.limit ?? 25, 50);

  await rateLimit(SOURCE_KEY);

  const url = buildSearchUrl(opts.industry, opts.location);
  const session = `google-${Date.now()}`;

  try {
    // 1. Navigate to Google Maps
    const nav = await runBrowserCmd(
      `agent-browser --session "${session}" open "${url}"`
    );
    if (!nav.ok) {
      result.errors.push(`navigate failed: ${nav.stderr}`);
      return result;
    }

    // 2. Wait for results sidebar
    await runBrowserCmd(
      `agent-browser --session "${session}" wait --selector "[role='feed']" --timeout 30000`
    );
    await sleepMs(2000);

    // 3. Dismiss consent dialog if present
    const consentJs = `
const buttons = document.querySelectorAll('button');
for (const b of buttons) {
  const t = (b.innerText || '').toLowerCase();
  if (t.includes('accept all') || t.includes('reject all') || t.includes('agree')) {
    b.click();
    break;
  }
}`;
    await runBrowserCmd(
      `agent-browser --session "${session}" eval --stdin`,
      consentJs
    );
    await sleepMs(2000);

    // 4. Scroll results sidebar to load more
    const scrollJs = `
const feed = document.querySelector('[role="feed"]');
if (feed) {
  for (let i = 0; i < 15; i++) { feed.scrollTop += 400; }
}`;
    await runBrowserCmd(
      `agent-browser --session "${session}" eval --stdin`,
      scrollJs
    );
    await sleepMs(2000);

    // 5. Extract business data from result cards
    const extractJs = `
(function() {
  const results = [];
  const seen = new Set();

  // Each result is an <a> inside [role="feed"] with an aria-label
  const links = document.querySelectorAll('[role="feed"] a[aria-label]');
  for (const a of links) {
    const name = a.getAttribute('aria-label') || '';
    if (!name || seen.has(name) || name.length < 2) continue;
    seen.add(name);

    const href = a.getAttribute('href') || '';
    const url = href.startsWith('http') ? href : 'https://www.google.com' + href;

    // Find the parent card container
    let card = a.closest('[role="article"]') || a.closest('div[class*="result"]');
    if (!card) {
      // Walk up to find a reasonable container
      card = a;
      for (let i = 0; i < 6; i++) {
        if (card.parentElement && card.parentElement.children.length >= 2) {
          card = card.parentElement;
        } else {
          break;
        }
      }
    }
    const text = card ? card.innerText : '';
    const lines = text.split('\\n').filter(l => l.trim());

    // Rating pattern: "4.5 (123)"  or  "★4.5 (123 reviews)"
    let rating = undefined;
    let reviewCount = undefined;
    for (const line of lines) {
      const m = line.match(/(\\d[.,]\\d)\\D*\\(?\\s*(\\d[,\\d]*)\\s*(?:reviews?\\)?)?/);
      if (m) {
        rating = parseFloat(m[1].replace(',', '.'));
        reviewCount = parseInt(m[2].replace(/[,\\s]/g, ''), 10) || undefined;
        break;
      }
    }

    // Extract address: look for patterns like "123 Main St" or "· Austin ·"
    let address = '';
    for (const line of lines) {
      if (/\\d+\\s+\\w+\\s+(Street|St|Avenue|Ave|Road|Rd|Blvd|Drive|Dr|Lane|Ln|Way|Ct|Court|Plaza|Pkwy|Hwy|Highway|Parkway|Loop|Trail)/i.test(line)) {
        address = line;
        break;
      }
    }
    if (!address) {
      // Try to find the line with a city/state pattern
      for (const line of lines) {
        if (/[A-Z][a-z]+,\\s*[A-Z]{2}/.test(line)) {
          address = line;
          break;
        }
      }
    }

    // Extract phone from text
    let phone = '';
    const phoneMatch = text.match(/(\\(?\\d{3}\\)?[\\s.-]?\\d{3}[\\s.-]?\\d{4})/);
    if (phoneMatch) phone = phoneMatch[1];

    // Extract website (lines that look like domains)
    let website = '';
    for (const line of lines) {
      if (/\\.[a-z]{2,}$/i.test(line) && !line.includes('google.') && line.length < 60) {
        website = line.startsWith('http') ? line : 'https://' + line;
        break;
      }
    }

    // Operating hours
    let hours = '';
    const hoursIdx = lines.findIndex(l => /(open|closed|Mon|Tue|Wed|Thu|Fri|Sat|Sun|AM|PM)/i.test(l));
    if (hoursIdx >= 0) {
      hours = lines.slice(hoursIdx, hoursIdx + 8).join(' | ');
    }

    // Description (first longer text block before address/phone)
    let description = '';
    for (const line of lines) {
      if (line.length > 30 && !/\\d{3}/.test(line) && !/google/i.test(line)) {
        description = line;
        break;
      }
    }

    results.push({
      business_name: name,
      google_business_url: url,
      address: address,
      phone: phone,
      website: website,
      reviews_rating: rating,
      reviews_count: reviewCount,
      hours: hours ? { raw: hours } : undefined,
      business_description: description,
    });

    if (results.length >= ${limit}) break;
  }
  return JSON.stringify(results);
})()`;

    const extractRes = await runBrowserCmd(
      `agent-browser --session "${session}" eval --stdin`,
      extractJs
    );

    let leadsArr: any[] = [];
    if (extractRes.stdout) {
      try {
        leadsArr = JSON.parse(extractRes.stdout);
      } catch {
        const m = extractRes.stdout.match(/\[[\s\S]*\]/);
        if (m) {
          try { leadsArr = JSON.parse(m[0]); } catch { /* ignore */ }
        }
      }
    }

    // Normalize
    for (const raw of leadsArr) {
      const lead: Partial<Lead> = {
        source: "google_maps",
        status: "discovered",
        industry: opts.industry,
        business_name: sanitizeText(raw.business_name),
        google_business_url: raw.google_business_url,
        phone: raw.phone || undefined,
        address: sanitizeText(raw.address) || undefined,
        website: raw.website || undefined,
        reviews_rating: raw.reviews_rating,
        reviews_count: raw.reviews_count,
        hours: raw.hours,
        business_description: sanitizeText(raw.business_description) || undefined,
      };

      // Parse city/state from address or opts
      const loc = parseLocation(lead.address);
      if (loc.city) lead.city = loc.city;
      if (loc.state) lead.state = loc.state;
      if (loc.zip) lead.zip = loc.zip;

      // Fallback to opts location
      if (!lead.city || !lead.state) {
        const parts = opts.location.split(",").map((s) => s.trim());
        if (parts.length === 2) {
          if (!lead.city) lead.city = parts[0];
          if (!lead.state) lead.state = parts[1];
        }
      }

      result.leads.push(lead);
    }

    result.totalFound = result.leads.length;
  } catch (err) {
    result.errors.push(`Google Maps error: ${(err as Error).message}`);
  } finally {
    await runBrowserCmd(
      `agent-browser --session "${session}" close --force`
    ).catch(() => {});
  }

  return result;
}
