"use client";

import { useState } from "react";
import { isDbAvailable, addMockLead } from "@/lib/lead-service";
import type { Lead, LeadStatus } from "@acquire/shared";

interface DiscoveredLead {
  business_name: string;
  industry?: string;
  phone?: string;
  city?: string;
  state?: string;
  website?: string;
  source: string;
  reviews_rating?: number;
  reviews_count?: number;
  description?: string;
}

const SOURCES = [
  { value: "google_maps", label: "Google Maps" },
  { value: "yelp", label: "Yelp" },
  { value: "yellowpages", label: "Yellow Pages" },
  { value: "bbb", label: "Better Business Bureau" },
  { value: "chamber-of-commerce", label: "Chamber of Commerce" },
  { value: "all", label: "All Sources" },
];

// Simulated discovery — generates realistic-looking dummy results
async function simulateDiscovery(
  source: string,
  industry: string,
  location: string,
  limit: number
): Promise<DiscoveredLead[]> {
  // Artificial delay to simulate scraping
  await new Promise((r) => setTimeout(r, 1200));

  const [city, state] = location.split(",").map((s) => s.trim());
  const results: DiscoveredLead[] = [];
  const prefixes = [
    "Apex", "Premier", "Elite", "Metro", "Capital", "Golden", "Silver", "Diamond",
    "First Choice", "Pro", "Peak", "Summit", "Valley", "Coastal", "City",
  ];

  for (let i = 0; i < Math.min(limit, 15); i++) {
    const prefix = prefixes[i % prefixes.length];
    results.push({
      business_name: `${prefix} ${industry}`,
      industry: industry || "Unknown",
      phone: `(${String(Math.floor(Math.random() * 900) + 100)}) 555-${String(Math.floor(Math.random() * 9000) + 1000).padStart(4, "0")}`,
      city: city || "Unknown",
      state: state || "Unknown",
      website: Math.random() > 0.3 ? `https://${prefix.toLowerCase().replace(/\s/g, "")}${industry.toLowerCase().replace(/\s/g, "")}.com` : undefined,
      source: source === "all" ? ["google_maps", "yelp", "bbb"][Math.floor(Math.random() * 3)] : source,
      reviews_rating: Math.round((3 + Math.random() * 2) * 10) / 10,
      reviews_count: Math.floor(Math.random() * 300) + 10,
      description: `${prefix} ${industry} serving ${city}, ${state}.`,
    });
  }

  return results;
}

export default function DiscoverPage() {
  const [source, setSource] = useState("google_maps");
  const [industry, setIndustry] = useState("");
  const [location, setLocation] = useState("");
  const [limit, setLimit] = useState(10);

  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<DiscoveredLead[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const dbAvailable = isDbAvailable();

  const handleDiscover = async () => {
    if (!industry.trim()) {
      setError("Please enter an industry keyword.");
      return;
    }
    if (!location.trim()) {
      setError("Please enter a location.");
      return;
    }

    setError(null);
    setRunning(true);
    setResults([]);

    try {
      const discovered = await simulateDiscovery(source, industry.trim(), location.trim(), limit);
      setResults(discovered);
      setSavedIds(new Set());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Discovery failed. Please try again.");
    } finally {
      setRunning(false);
    }
  };

  const handleSave = async (lead: DiscoveredLead) => {
    if (!dbAvailable) return;

    const newLead: Lead = {
      id: `lead-mock-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      organization_id: "org-001",
      business_name: lead.business_name,
      industry: lead.industry,
      phone: lead.phone,
      city: lead.city,
      state: lead.state,
      website: lead.website,
      source: lead.source,
      reviews_rating: lead.reviews_rating,
      reviews_count: lead.reviews_count,
      business_description: lead.description,
      status: "discovered" as LeadStatus,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      overall_priority_score: Math.floor(Math.random() * 40) + 40,
      opportunity_score: Math.floor(Math.random() * 50) + 30,
    };

    addMockLead(newLead);
    setSavedIds((prev) => new Set(prev).add(lead.business_name + lead.phone));
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Discover Leads</h1>

      {/* DB Notice */}
      {!dbAvailable && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800 p-4">
          <div className="flex items-center gap-3">
            <svg className="h-5 w-5 text-amber-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 9v2m0 4h.01M12 3l9.66 16.5H2.34L12 3z" />
            </svg>
            <div>
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                Database required to save leads
              </p>
              <p className="text-sm text-amber-700 dark:text-amber-400 mt-0.5">
                Set <code className="text-xs bg-amber-100 dark:bg-amber-800 px-1 rounded">SUPABASE_URL</code> and{" "}
                <code className="text-xs bg-amber-100 dark:bg-amber-800 px-1 rounded">SUPABASE_ANON_KEY</code> to enable lead storage.
                Discovery results will still display below.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Discovery Form */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5 mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Source</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              {SOURCES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Industry</label>
            <input
              type="text"
              placeholder="e.g. plumbers"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Location</label>
            <input
              type="text"
              placeholder="e.g. Austin, TX"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Limit</label>
            <input
              type="number"
              min={1}
              max={50}
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <button
            onClick={handleDiscover}
            disabled={running}
            className="w-full rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {running ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Discovering...
              </>
            ) : (
              "Start Discovery"
            )}
          </button>
        </div>

        {error && (
          <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>
        )}
      </div>

      {/* Results */}
      {running && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
          <svg className="animate-spin mx-auto h-8 w-8 text-indigo-500 mb-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-gray-500 dark:text-gray-400">Searching for {industry || "leads"} in {location || "your area"}...</p>
        </div>
      )}

      {!running && results.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Results ({results.length})
            </h2>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="hidden sm:grid grid-cols-5 gap-4 px-6 py-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              <span>Business</span>
              <span>Location</span>
              <span>Website</span>
              <span>Rating</span>
              <span>Action</span>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-700">
              {results.map((lead, idx) => (
                <div key={idx} className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4 px-6 py-4">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white text-sm">{lead.business_name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{lead.description}</p>
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">
                    <p>{lead.city}, {lead.state}</p>
                    {lead.phone && <p className="text-xs text-gray-400 dark:text-gray-500">{lead.phone}</p>}
                  </div>
                  <div className="hidden sm:block text-sm">
                    {lead.website ? (
                      <a href={lead.website} target="_blank" rel="noopener noreferrer"
                        className="text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 truncate block">
                        {lead.website.replace(/^https?:\/\//, "")}
                      </a>
                    ) : (
                      <span className="text-red-500 dark:text-red-400 text-xs">No website</span>
                    )}
                  </div>
                  <div className="hidden sm:block text-sm text-gray-600 dark:text-gray-300">
                    {lead.reviews_rating && (
                      <span className="text-yellow-500">★ {lead.reviews_rating}</span>
                    )}
                    <span className="text-xs text-gray-400 block">({lead.reviews_count} reviews)</span>
                  </div>
                  <div>
                    {dbAvailable ? (
                      savedIds.has(lead.business_name + lead.phone) ? (
                        <span className="inline-flex items-center text-xs font-medium text-green-600 dark:text-green-400">
                          ✓ Saved
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSave(lead)}
                          className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
                        >
                          Save to CRM
                        </button>
                      )
                    ) : (
                      <span className="text-xs text-gray-400 dark:text-gray-500" title="Database not connected">
                        Save disabled
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!running && results.length === 0 && !error && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center text-gray-400 dark:text-gray-500">
          <svg className="mx-auto h-12 w-12 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <p className="text-lg font-medium">No discovery results yet</p>
          <p className="mt-1 text-sm">Choose a source, industry, and location, then click "Start Discovery".</p>
        </div>
      )}
    </div>
  );
}
