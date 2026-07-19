// ── Better Business Bureau (bbb.org) scraper ──
//
// Uses agent-browser since bbb.org search results require JS.
// Searches by category + location, extracts: business_name, phone, address,
// website, bbb_url, rating, accreditation status.

import type { Lead } from "@acquire/shared";
import {
  ScraperOptions,
  ScraperResult,
  emptyResult,
  rateLimit,
  runBrowserCmd,
  sleepMs,
  sanitizeText,
  parseNumber,
  parseLocation,
} from "./base";

const SOURCE = "bbb" as const;
const SOURCE_KEY = "bbb";

function buildSearchUrl(category: string, location: string): string {
  const q = encodeURIComponent(category);
  const loc = encodeURIComponent(location);
  return `https://www.bbb.org/search?find_text=${q}&find_loc=${loc}`;
}

export async function searchBBB(
  opts: ScraperOptions
): Promise<ScraperResult> {
  const result = emptyResult(SOURCE);
  const limit = Math.min(opts.limit ?? 25, 50);

  await rateLimit(SOURCE_KEY);

  const url = buildSearchUrl(opts.industry, opts.location);
  const session = `bbb-${Date.now()}`;

  try {
    const nav = await runBrowserCmd(
      `agent-browser --session "${session}" open "${url}"`
    );
    if (!nav.ok) {
      result.errors.push(`navigate failed: ${nav.stderr}`);
      return result;
    }

    // Wait for results
    await runBrowserCmd(
      `agent-browser --session "${session}" wait --selector "[class*='result'], [class*='search-result']" --timeout 30000`
    );
    await sleepMs(4000);

    // Extract results
    const extractJs = `
(function() {
  const results = [];
  const seen = new Set();

  // BBB result cards
  const cards = document.querySelectorAll('[class*="MuiCard-root"], [class*="result-item"], [class*="search-result"], article');
  if (cards.length === 0) {
    // Fallback: look for any structured result
    const altCards = document.querySelectorAll('a[href*="/us/"]');
    for (const a of altCards) {
      const container = a.closest('div[class*="result"]') || a.parentElement?.parentElement;
      if (!container) continue;
      const text = container.innerText;
      const lines = text.split('\\n').filter(l => l.trim());
      if (lines.length < 2) continue;
      const name = lines[0];
      if (!name || seen.has(name)) continue;
      seen.add(name);
      results.push({ business_name: name, bbb_url: a.href, text });
    }
    return JSON.stringify(results);
  }

  for (const card of cards) {
    const text = card.innerText;
    const lines = text.split('\\n').filter(l => l.trim());
    if (lines.length < 2) continue;

    const name = lines[0];
    if (!name || seen.has(name)) continue;
    seen.add(name);

    // BBB URL
    let bbbUrl = '';
    const link = card.querySelector('a[href*="/us/"]');
    if (link) {
      bbbUrl = link.href.startsWith('http') ? link.href : 'https://www.bbb.org' + link.getAttribute('href');
    }

    // BBB Rating (letter grade A+ through F)
    let bbbRating = '';
    const ratingMatch = text.match(/\\b([A-F][+-]?)\\s*(?:rating|BBB)?\\b/i);
    if (ratingMatch) bbbRating = ratingMatch[1];

    // Star rating
    let starRating = undefined;
    const starMatch = text.match(/(\\d[.,]\\d)\\s*\\/\\s*5/);
    if (starMatch) starRating = parseFloat(starMatch[1].replace(',', '.'));

    // Review count
    let reviewCount = undefined;
    const reviewMatch = text.match(/(\\d[,\\d]*)\\s*(?:customer\\s*)?reviews?/i);
    if (reviewMatch) reviewCount = parseInt(reviewMatch[1].replace(/[,\\s]/g, ''), 10);

    // Phone
    let phone = '';
    const pm = text.match(/(\\(?\\d{3}\\)?[\\s.-]?\\d{3}[\\s.-]?\\d{4})/);
    if (pm) phone = pm[1];

    // Address
    let address = '';
    for (const line of lines) {
      if (/\\d+\\s+\\w+\\s+(St|Street|Ave|Avenue|Rd|Road|Blvd|Dr|Drive|Ln|Lane|Way|Ct|Plaza|Pkwy|Hwy|Highway|Loop|Trail)/i.test(line)) {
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

    // Website
    let website = '';
    const webLink = card.querySelector('a[href*="http"]:not([href*="bbb.org"])');
    if (webLink) {
      website = webLink.href;
    }

    // Description
    let description = '';
    for (const line of lines) {
      if (line.length > 40 && !/\\d{3}/.test(line) && !/bbb/i.test(line) && line !== name) {
        description = line;
        break;
      }
    }

    // Accreditation
    const accredited = /accredited/i.test(text);

    results.push({
      business_name: name,
      bbb_url: bbbUrl,
      phone: phone,
      address: address,
      website: website,
      reviews_rating: starRating,
      reviews_count: reviewCount,
      bbb_rating: bbbRating,
      business_description: description,
      accredited: accredited,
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
        source: "bbb",
        status: "discovered",
        industry: opts.industry,
        business_name: sanitizeText(raw.business_name),
        bbb_url: raw.bbb_url || undefined,
        phone: raw.phone || undefined,
        address: sanitizeText(raw.address) || undefined,
        website: raw.website || undefined,
        reviews_rating: raw.reviews_rating,
        reviews_count: raw.reviews_count,
        business_description: sanitizeText(raw.business_description) || undefined,
      };

      // Store BBB rating in notes for now (not a direct field on Lead)
      if (raw.bbb_rating) {
        lead.notes = `BBB Rating: ${raw.bbb_rating}${raw.accredited ? ' (Accredited)' : ''}`;
      }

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
    result.errors.push(`BBB error: ${(err as Error).message}`);
  } finally {
    await runBrowserCmd(
      `agent-browser --session "${session}" close --force`
    ).catch(() => {});
  }

  return result;
}
