// ── Base scraper utilities: rate limiting, retry, sanitization, UA rotation ──

import { exec } from "child_process";
import type { Lead, LeadSource } from "@acquire/shared";

/** Standardized result from any scraper module. */
export interface ScraperResult {
  leads: Partial<Lead>[];
  source: LeadSource;
  totalFound: number;
  errors: string[];
}

/** Options every scraper accepts. */
export interface ScraperOptions {
  /** Industry keyword or business category to search for. */
  industry: string;
  /** City + state string, e.g. "Austin, TX". */
  location: string;
  /** Maximum number of results to return (default: 25, max: 50). */
  limit?: number;
}

/** User-agent pool rotated per-request to reduce fingerprinting. */
const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
  "Mozilla/5.0 (X11; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
];

let _uaIndex = 0;

/** Return the next user-agent string (round-robin). */
export function nextUserAgent(): string {
  const ua = USER_AGENTS[_uaIndex];
  _uaIndex = (_uaIndex + 1) % USER_AGENTS.length;
  return ua;
}

/** Min milliseconds between requests to the same source. */
const MIN_DELAY_MS = 2_000;
const _lastRequest: Record<string, number> = {};

/**
 * Wait until at least `MIN_DELAY_MS` has passed since the last request
 * to `sourceKey`, then record the current timestamp.
 */
export async function rateLimit(sourceKey: string): Promise<void> {
  const last = _lastRequest[sourceKey] ?? 0;
  const elapsed = Date.now() - last;
  if (elapsed < MIN_DELAY_MS) {
    await sleep(MIN_DELAY_MS - elapsed);
  }
  _lastRequest[sourceKey] = Date.now();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry an async function up to `maxRetries` times with exponential backoff.
 * Returns the first successful result, or throws the last error.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelayMs = 1_000
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < maxRetries) {
        const delay = baseDelayMs * Math.pow(2, attempt - 1);
        console.warn(
          `[retry] attempt ${attempt}/${maxRetries} failed, waiting ${delay}ms: ${(err as Error).message}`
        );
        await sleep(delay);
      }
    }
  }
  throw lastErr;
}

/** Strip HTML tags, trim whitespace, collapse multi-spaces. */
export function sanitizeText(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Parse a string like "4.5" or "120 reviews" into a number. */
export function parseNumber(raw: string | null | undefined): number | undefined {
  if (!raw) return undefined;
  const match = raw.replace(/,/g, "").match(/([\d.]+)/);
  return match ? parseFloat(match[1]) : undefined;
}

/** Best-effort parse city/state from a "City, ST ZIP" address line. */
export function parseLocation(
  raw: string | null | undefined
): { city?: string; state?: string; zip?: string } {
  if (!raw) return {};
  // Patterns: "Austin, TX 78701", "Austin, TX", "Austin TX 78701"
  const m = raw.match(
    /^([^,]+?)\s*,?\s*([A-Z]{2})\s*,?\s*(\d{5}(?:-\d{4})?)?/
  );
  if (m) {
    return { city: m[1].trim(), state: m[2], zip: m[3] };
  }
  return {};
}

/** Build an empty scraper result template. */
export function emptyResult(source: LeadSource): ScraperResult {
  return { leads: [], source, totalFound: 0, errors: [] };
}

// ── Browser command runner for agent-browser based scrapers ──

export interface BrowserCmdResult {
  ok: boolean;
  stdout: string;
  stderr: string;
}

/**
 * Run an agent-browser CLI command. When `stdin` is provided it is piped
 * to the process (useful for eval --stdin scripts).
 */
export function runBrowserCmd(
  cmd: string,
  stdin?: string
): Promise<BrowserCmdResult> {
  return new Promise((resolve) => {
    const child = exec(
      cmd,
      { env: { ...process.env }, maxBuffer: 10 * 1024 * 1024 },
      (error, stdout, stderr) => {
        resolve({
          ok: error === null || error.code === 0,
          stdout: stdout.trim(),
          stderr: stderr.trim(),
        });
      }
    );

    if (stdin && child.stdin) {
      child.stdin.write(stdin);
      child.stdin.end();
    }
  });
}

/** Promise-based sleep. */
export function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
