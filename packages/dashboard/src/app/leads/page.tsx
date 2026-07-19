"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { Lead, LeadFilters, LeadStatus, PaginatedResult } from "@acquire/shared";
import { listLeads } from "@/lib/lead-service";

const ALL_STATUSES: { value: LeadStatus | ""; label: string }[] = [
  { value: "", label: "All Statuses" },
  { value: "discovered", label: "Discovered" },
  { value: "enriched", label: "Enriched" },
  { value: "website_previewed", label: "Website Previewed" },
  { value: "contacted", label: "Contacted" },
  { value: "engaged", label: "Engaged" },
  { value: "closed_won", label: "Won" },
  { value: "closed_lost", label: "Lost" },
  { value: "archived", label: "Archived" },
];

const PAGE_SIZE = 25;

function ScoreBadge({ score }: { score?: number }) {
  const s = score ?? 0;
  let color: string;
  if (s >= 80) color = "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300";
  else if (s >= 60) color = "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300";
  else if (s >= 40) color = "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300";
  else color = "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300";

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>
      {s}
    </span>
  );
}

function StatusBadge({ status }: { status: LeadStatus }) {
  const map: Record<LeadStatus, string> = {
    discovered: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    enriched: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
    website_previewed: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
    contacted: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    engaged: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
    closed_won: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
    closed_lost: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    archived: "bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400",
  };

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${map[status]}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

function SkeletonRow() {
  return (
    <div className="grid grid-cols-6 gap-4 px-6 py-3 animate-pulse">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-4 bg-gray-200 dark:bg-gray-700 rounded" />
      ))}
    </div>
  );
}

export default function LeadsPage() {
  const router = useRouter();
  const [data, setData] = useState<PaginatedResult<Lead> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [status, setStatus] = useState<LeadStatus | "">("");
  const [industry, setIndustry] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [search, setSearch] = useState("");
  const [minScore, setMinScore] = useState(0);
  const [maxScore, setMaxScore] = useState(100);

  // Sort
  const [sortBy, setSortBy] = useState<"date" | "name" | "score">("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  // Pagination
  const [page, setPage] = useState(0);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const filters: LeadFilters = {
        status: status || undefined,
        industry: industry || undefined,
        city: city || undefined,
        state: state || undefined,
        search: search || undefined,
        min_score: minScore > 0 ? minScore : undefined,
        max_score: maxScore < 100 ? maxScore : undefined,
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
        order_by: sortBy,
        order_dir: sortDir,
      };
      const result = await listLeads(filters);
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load leads");
    } finally {
      setLoading(false);
    }
  }, [status, industry, city, state, search, minScore, maxScore, sortBy, sortDir, page]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  // Reset page when filters change
  useEffect(() => {
    setPage(0);
  }, [status, industry, city, state, search, minScore, maxScore]);

  const handleSort = (field: "date" | "name" | "score") => {
    if (sortBy === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
  };

  const SortIcon = ({ field }: { field: "date" | "name" | "score" }) => {
    if (sortBy !== field) return <span className="ml-1 text-gray-300 dark:text-gray-600">↕</span>;
    return <span className="ml-1 text-indigo-500">{sortDir === "asc" ? "↑" : "↓"}</span>;
  };

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 0;
  const startItem = data ? data.offset + 1 : 0;
  const endItem = data ? Math.min(data.offset + PAGE_SIZE, data.total) : 0;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Leads</h1>
        <a
          href="/discover"
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
        >
          Discover Leads
        </a>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-6 space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as LeadStatus | "")}
              className="block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            >
              {ALL_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Industry</label>
            <input
              type="text"
              placeholder="e.g. Plumbing"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">City</label>
            <input
              type="text"
              placeholder="e.g. Austin"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">State</label>
            <input
              type="text"
              placeholder="e.g. TX"
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
              Score: {minScore}–{maxScore}
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="range"
                min={0}
                max={100}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="w-full h-1.5 accent-indigo-500"
              />
              <input
                type="range"
                min={0}
                max={100}
                value={maxScore}
                onChange={(e) => setMaxScore(Number(e.target.value))}
                className="w-full h-1.5 accent-indigo-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Search</label>
            <input
              type="text"
              placeholder="Business name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 p-4 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Data Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
        {/* Table Header */}
        <div className="hidden md:grid grid-cols-6 gap-4 px-6 py-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
          <button onClick={() => handleSort("name")} className="flex items-center hover:text-gray-700 dark:hover:text-gray-200 text-left">
            Business <SortIcon field="name" />
          </button>
          <span>Location</span>
          <span>Website</span>
          <button onClick={() => handleSort("score")} className="flex items-center hover:text-gray-700 dark:hover:text-gray-200 text-left">
            Score <SortIcon field="score" />
          </button>
          <span>Status</span>
          <button onClick={() => handleSort("date")} className="flex items-center hover:text-gray-700 dark:hover:text-gray-200 text-left">
            Discovered <SortIcon field="date" />
          </button>
        </div>

        {/* Loading skeleton */}
        {loading && data === null && (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && data && data.data.length === 0 && (
          <div className="px-6 py-16 text-center text-gray-400 dark:text-gray-500">
            <svg className="mx-auto h-12 w-12 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
            <p className="text-lg font-medium">No leads discovered yet</p>
            <p className="mt-1 text-sm">
              Run a discovery scan to find businesses in your target market.
            </p>
            <a href="/discover" className="mt-4 inline-block text-indigo-600 hover:text-indigo-500 font-medium text-sm">
              Start a discovery scan →
            </a>
          </div>
        )}

        {/* Data rows */}
        {!loading && data && data.data.length > 0 && (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {data.data.map((lead) => (
              <div
                key={lead.id}
                onClick={() => router.push(`/leads/${lead.id}`)}
                className="grid grid-cols-2 md:grid-cols-6 gap-3 md:gap-4 px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-750 cursor-pointer transition-colors"
              >
                <div className="md:col-span-1">
                  <p className="font-medium text-gray-900 dark:text-white text-sm truncate">
                    {lead.business_name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {lead.industry ?? "—"}
                  </p>
                </div>
                <div className="md:col-span-1 text-sm text-gray-600 dark:text-gray-300">
                  <p className="truncate">{lead.city}, {lead.state}</p>
                  {lead.phone && <p className="text-xs text-gray-400 dark:text-gray-500 truncate">{lead.phone}</p>}
                </div>
                <div className="hidden md:block md:col-span-1 text-sm">
                  {lead.website ? (
                    <a
                      href={lead.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 truncate block"
                    >
                      {lead.website.replace(/^https?:\/\//, "")}
                    </a>
                  ) : (
                    <span className="text-red-500 dark:text-red-400 text-xs">No website</span>
                  )}
                </div>
                <div className="md:col-span-1">
                  <ScoreBadge score={lead.overall_priority_score} />
                  {lead.reviews_rating && (
                    <span className="ml-2 text-xs text-yellow-500">★ {lead.reviews_rating}</span>
                  )}
                </div>
                <div className="md:col-span-1">
                  <StatusBadge status={lead.status} />
                </div>
                <div className="md:col-span-1 text-xs text-gray-500 dark:text-gray-400">
                  <p className="truncate">{lead.source}</p>
                  <p>{new Date(lead.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {data && data.total > 0 && (
          <div className="px-6 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 flex items-center justify-between text-sm">
            <p className="text-gray-500 dark:text-gray-400">
              {startItem}–{endItem} of {data.total}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-3 py-1.5 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= totalPages - 1}
                className="px-3 py-1.5 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
