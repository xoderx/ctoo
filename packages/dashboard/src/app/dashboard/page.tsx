"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Lead, PaginatedResult } from "@acquire/shared";
import { listLeads } from "@/lib/lead-service";

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5">
      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{value}</p>
      {sub && <p className="mt-1 text-sm text-gray-400 dark:text-gray-500">{sub}</p>}
    </div>
  );
}

function StatusBar({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 text-sm text-gray-600 dark:text-gray-400 truncate">{label}</span>
      <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-3">
        <div className={`h-3 rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-10 text-sm font-medium text-gray-900 dark:text-white text-right">{count}</span>
      <span className="w-8 text-xs text-gray-400 text-right">{pct}%</span>
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  discovered: "bg-gray-400",
  enriched: "bg-indigo-500",
  website_previewed: "bg-purple-500",
  contacted: "bg-blue-500",
  engaged: "bg-cyan-500",
  closed_won: "bg-green-500",
  closed_lost: "bg-red-500",
  archived: "bg-stone-400",
};

const STATUS_LABELS: Record<string, string> = {
  discovered: "Discovered",
  enriched: "Enriched",
  website_previewed: "Previewed",
  contacted: "Contacted",
  engaged: "Engaged",
  closed_won: "Won",
  closed_lost: "Lost",
  archived: "Archived",
};

export default function DashboardPage() {
  const router = useRouter();
  const [allLeads, setAllLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        // Get all leads without pagination for stats
        const result: PaginatedResult<Lead> = await listLeads({ limit: 1000 });
        setAllLeads(result.data);
      } catch {
        setAllLeads([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const totalLeads = allLeads.length;

  // Avg opportunity score
  const avgScore =
    totalLeads > 0
      ? Math.round(allLeads.reduce((sum, l) => sum + (l.overall_priority_score ?? 0), 0) / totalLeads)
      : 0;

  // Status distribution
  const statusCounts: Record<string, number> = {};
  allLeads.forEach((l) => {
    statusCounts[l.status] = (statusCounts[l.status] ?? 0) + 1;
  });

  // Industry distribution
  const industryCounts: Record<string, number> = {};
  allLeads.forEach((l) => {
    const ind = l.industry ?? "Unknown";
    industryCounts[ind] = (industryCounts[ind] ?? 0) + 1;
  });
  const topIndustries = Object.entries(industryCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10);

  // Source distribution
  const sourceCounts: Record<string, number> = {};
  allLeads.forEach((l) => {
    const src = l.source ?? "unknown";
    sourceCounts[src] = (sourceCounts[src] ?? 0) + 1;
  });
  const topSources = Object.entries(sourceCounts).sort(([, a], [, b]) => b - a);

  // Recent leads
  const recentLeads = [...allLeads]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 10);

  // Won deals
  const wonCount = statusCounts["closed_won"] ?? 0;

  if (loading) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Dashboard</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5 animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24 mb-3" />
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-16" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Dashboard</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Leads" value={totalLeads} sub="All time" />
        <StatCard label="Avg Opportunity Score" value={avgScore} sub="Out of 100" />
        <StatCard label="Deals Won" value={wonCount} sub={totalLeads > 0 ? `${Math.round((wonCount / totalLeads) * 100)}% close rate` : undefined} />
        <StatCard label="Industries" value={topIndustries.length} sub="Unique industries" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Leads by Status */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-4">
            Leads by Status
          </h3>
          <div className="space-y-3">
            {Object.entries(STATUS_LABELS).map(([key, label]) => {
              const count = statusCounts[key] ?? 0;
              return (
                <StatusBar
                  key={key}
                  label={label}
                  count={count}
                  total={totalLeads}
                  color={STATUS_COLORS[key] ?? "bg-gray-400"}
                />
              );
            })}
          </div>
        </div>

        {/* Leads by Industry */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-4">
            Leads by Industry
          </h3>
          {topIndustries.length === 0 ? (
            <p className="text-gray-400 dark:text-gray-500 text-sm">No data</p>
          ) : (
            <div className="space-y-2">
              {topIndustries.map(([industry, count]) => (
                <div key={industry} className="flex items-center gap-3">
                  <span className="text-sm text-gray-600 dark:text-gray-400 flex-1 truncate">{industry}</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Leads by Source + Recent Leads */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Leads by Source */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-4">
            Leads by Source
          </h3>
          {topSources.length === 0 ? (
            <p className="text-gray-400 dark:text-gray-500 text-sm">No data</p>
          ) : (
            <div className="space-y-2">
              {topSources.map(([source, count]) => (
                <div key={source} className="flex items-center gap-3">
                  <span className="text-sm text-gray-600 dark:text-gray-400 flex-1 truncate capitalize">
                    {source.replace(/_/g, " ")}
                  </span>
                  <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                    <div
                      className="h-2.5 rounded-full bg-indigo-500"
                      style={{ width: `${totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-gray-900 dark:text-white w-8 text-right">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Leads */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-4">
            Recent Leads
          </h3>
          {recentLeads.length === 0 ? (
            <p className="text-gray-400 dark:text-gray-500 text-sm">No leads yet</p>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-700 -mx-5 -mb-5">
              {recentLeads.map((lead) => (
                <button
                  key={lead.id}
                  onClick={() => router.push(`/leads/${lead.id}`)}
                  className="w-full text-left px-5 py-3 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{lead.business_name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {lead.industry} · {lead.city}, {lead.state}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                      (lead.overall_priority_score ?? 0) >= 80 ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" :
                      (lead.overall_priority_score ?? 0) >= 60 ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" :
                      "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                    }`}>
                      {lead.overall_priority_score ?? "—"}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
