// ── Yelp scraper ──
//
// Uses agent-browser for JS-rendered Yelp search.
// Searches by category + location, scrolls results, extracts business data.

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

const SOURCE = "yelp" as const;
const SOURCE_KEY = "yelp";

function buildSearchUrl(category: string, location: string): string {
  const q = encodeURIComponent(category);
  const loc = encodeURIComponent(location);
  return `https://www.yelp.com/search?find_desc=${q}&find_loc=${loc}`;
}

export async function searchYelp(
  opts: ScraperOptions
): Promise<ScraperResult> {
  const result = emptyResult(SOURCE);
  const limit = Math.min(opts.limit ?? 25, 50);

  await rateLimit(SOURCE_KEY);

  const url = buildSearchUrl(opts.industry, opts.location);
  const session = `yelp-${Date.now()}`;

  try {
    // 1. Navigate
    const nav = await runBrowserCmd(
      `agent-browser --session "${session}" open "${url}"`
    );
    if (!nav.ok) {
      result.errors.push(`navigate failed: ${nav.stderr}`);
      return result;
    }

    // 2. Wait for results
    await runBrowserCmd(
      `agent-browser --session "${session}" wait --selector "[data-testid='serp-iaction']" --timeout 30000`
    );
    await sleepMs(3000);

    // Dismiss cookie banner if present
    const cookieJs = `
document.querySelectorAll('button').forEach(b => {
  if (/accept|agree|ok|got it/i.test(b.innerText)) b.click();
});`;
    await runBrowserCmd(
      `agent-browser --session "${session}" eval --stdin`,
      cookieJs
    );
    await sleepMs(1500);

    // 3. Scroll to load more
    const scrollJs = `
for (let i = 0; i < 20; i++) { window.scrollBy(0, 500); }
`;
    await runBrowserCmd(
      `agent-browser --session "${session}" eval --stdin`,
      scrollJs
    );
    await sleepMs(3000);

    // 4. Extract results
    const extractJs = `
(function() {
  const results = [];
  const seen = new Set();

  // Yelp search result cards
  const cards = document.querySelectorAll('[data-testid="serp-iaction"]');
  for (const card of cards) {
    const text = card.innerText;
    const lines = text.split('\\n').filter(l => l.trim());
    if (lines.length < 2) continue;

    const name = lines[0];
    if (!name || seen.has(name)) continue;
    seen.add(name);

    // Rating: look for a number like "4.5" followed by review count
    let rating = undefined;
    let reviewCount = undefined;
    for (const line of lines) {
      const rm = line.match(/^(\\d[.,]\\d)\\s*\\(?\\s*(\\d[,\\d]*)\\s*(?:reviews?)?\\)?$/);
      if (rm) {
        rating = parseFloat(rm[1].replace(',', '.'));
        reviewCount = parseInt(rm[2].replace(/[,\\s]/g, ''), 10) || undefined;
        break;
      }
    }

    // Price level, categories
    let categories = '';
    for (const line of lines) {
      if (/\\$+/.test(line) || /restaurant|bar|cafe|shop|service|plumb/i.test(line)) {
        categories = line;
        break;
      }
    }

    // Address
    let address = '';
    for (const line of lines) {
      if (/\\d+\\s+\\w+\\s+(St|Street|Ave|Rd|Blvd|Dr|Ln|Way|Ct|Hwy|Pkwy|Plaza|Loop|Trail|Parkway|Highway|Drive)/i.test(line)) {
        address = line;
        break;
      }
    }
    if (!address) {
      for (const line of lines) {
        if (/[A-Z][a-z]+,\\s*[A-Z]{2}\\s*\\d{5}?/.test(line)) {
          address = line;
          break;
        }
      }
    }

    // Phone
    let phone = '';
    const pm = text.match(/(\\(?\\d{3}\\)?[\\s.-]?\\d{3}[\\s.-]?\\d{4})/);
    if (pm) phone = pm[1];

    // Get the Yelp URL from the link
    let yelpUrl = '';
    const link = card.querySelector('a[href*="/biz/"]');
    if (link) {
      const h = link.getAttribute('href') || '';
      yelpUrl = h.startsWith('http') ? h : 'https://www.yelp.com' + h;
    }

    // Hours / open status
    let hoursText = '';
    for (const line of lines) {
      if (/(open|closed|Mon|Tue|Wed|Thu|Fri|Sat|Sun|AM|PM)/i.test(line)) {
        hoursText = line;
        break;
      }
    }

    // Photos count
    let photos: string[] = [];
    const imgs = card.querySelectorAll('img');
    for (const img of imgs) {
      const src = img.getAttribute('src') || '';
      if (src && src.startsWith('http') && photos.length < 5) {
        photos.push(src);
      }
    }

    results.push({
      business_name: name,
      yelp_url: yelpUrl,
      phone: phone,
      address: address,
      reviews_rating: rating,
      reviews_count: reviewCount,
      hours: hoursText ? { raw: hoursText } : undefined,
      business_description: categories,
      photos: photos.length > 0 ? photos : undefined,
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

    for (const raw of leadsArr) {
      const lead: Partial<Lead> = {
        source: "yelp",
        status: "discovered",
        industry: opts.industry,
        business_name: sanitizeText(raw.business_name),
        yelp_url: raw.yelp_url || undefined,
        phone: raw.phone || undefined,
        address: sanitizeText(raw.address) || undefined,
        reviews_rating: raw.reviews_rating,
        reviews_count: raw.reviews_count,
        hours: raw.hours,
        business_description: sanitizeText(raw.business_description) || undefined,
        photos: raw.photos,
      };

      const loc = parseLocation(lead.address);
      if (loc.city) lead.city = loc.city;
      if (loc.state) lead.state = loc.state;
      if (loc.zip) lead.zip = loc.zip;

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
    result.errors.push(`Yelp error: ${(err as Error).message}`);
  } finally {
    await runBrowserCmd(
      `agent-browser --session "${session}" close --force`
    ).catch(() => {});
  }

  return result;
}
