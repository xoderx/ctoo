"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { Lead } from "@acquire/shared";
import { getLead } from "@/lib/lead-service";

function ScoreBar({ label, value }: { label: string; value?: number }) {
  const v = value ?? 0;
  let color: string;
  if (v >= 80) color = "bg-green-500";
  else if (v >= 60) color = "bg-blue-500";
  else if (v >= 40) color = "bg-yellow-500";
  else color = "bg-red-500";

  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-600 dark:text-gray-400">{label}</span>
        <span className="font-medium text-gray-900 dark:text-white">{v}</span>
      </div>
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
        <div className={`h-2 rounded-full ${color} transition-all`} style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-4">
        {title}
      </h3>
      {children}
    </div>
  );
}

function Field({ label, value, link }: { label: string; value?: string | number | null; link?: boolean }) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="mb-2">
      <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="text-sm text-gray-900 dark:text-gray-100 mt-0.5 break-words">
        {link && typeof value === "string" && value.startsWith("http") ? (
          <a
            href={value as string}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            {value}
          </a>
        ) : typeof value === "number" ? (
          value.toLocaleString()
        ) : (
          value
        )}
      </dd>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-48" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 bg-gray-200 dark:bg-gray-700 rounded" />
        ))}
      </div>
    </div>
  );
}

export default function LeadDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await getLead(id);
        if (!result) {
          setError("Lead not found");
        } else {
          setLead(result);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load lead");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <div>
        <button onClick={() => router.back()} className="mb-6 text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
          ← Back to Leads
        </button>
        <Skeleton />
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div>
        <button onClick={() => router.back()} className="mb-6 text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
          ← Back to Leads
        </button>
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-red-200 dark:border-red-800 p-8 text-center">
          <p className="text-red-600 dark:text-red-400 font-medium">{error ?? "Lead not found"}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <button onClick={() => router.back()} className="text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 mb-2 inline-block">
            ← Back to Leads
          </button>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{lead.business_name}</h1>
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            {lead.industry && (
              <span className="inline-flex items-center rounded-full bg-indigo-100 dark:bg-indigo-900/40 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                {lead.industry}
              </span>
            )}
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
              lead.status === "closed_won" ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" :
              lead.status === "closed_lost" ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" :
              "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
            }`}>
              {lead.status.replace(/_/g, " ")}
            </span>
            {lead.overall_priority_score !== undefined && (
              <span className="inline-flex items-center rounded-full bg-blue-100 dark:bg-blue-900/40 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-300">
                Priority: {lead.overall_priority_score}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Info */}
          <Section title="Basic Information">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
              <Field label="Business Name" value={lead.business_name} />
              <Field label="Industry" value={lead.industry} />
              <Field label="Phone" value={lead.phone} />
              <Field label="Email" value={lead.email} />
              <Field label="Address" value={lead.address} />
              <Field label="City" value={lead.city} />
              <Field label="State" value={lead.state} />
              <Field label="ZIP" value={lead.zip} />
              <Field label="Country" value={lead.country} />
              <Field label="Owner Name" value={lead.owner_name} />
              <Field label="Company Size" value={lead.estimated_company_size} />
              <Field label="Est. Revenue" value={lead.estimated_revenue} />
              <Field label="Years in Business" value={lead.years_in_business} />
              <Field label="Description" value={lead.business_description} />
              <Field label="Source" value={lead.source} />
              <Field label="Discovered" value={lead.created_at ? new Date(lead.created_at).toLocaleString() : null} />
              <Field label="Updated" value={lead.updated_at ? new Date(lead.updated_at).toLocaleString() : null} />
            </dl>
          </Section>

          {/* Online Presence */}
          <Section title="Online Presence">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
              <Field label="Website" value={lead.website} link />
              <Field label="Google Business" value={lead.google_business_url} link />
              <Field label="Yelp" value={lead.yelp_url} link />
              <Field label="Facebook" value={lead.facebook_url} link />
              <Field label="BBB" value={lead.bbb_url} link />
              <Field label="Rating" value={lead.reviews_rating} />
              <Field label="Review Count" value={lead.reviews_count} />
              <Field label="Has Schema Markup" value={lead.has_schema_markup ? "Yes" : "No"} />
              <Field label="Has Analytics" value={lead.has_analytics ? "Yes" : "No"} />
              <Field label="Google Optimized" value={lead.google_business_optimized ? "Yes" : "No"} />
              <Field label="Mobile Responsive" value={lead.mobile_responsive ? "Yes" : "No"} />
              <Field label="Broken Links" value={lead.broken_links_count} />
            </dl>
          </Section>
        </div>

        {/* Right column: scores */}
        <div className="space-y-6">
          {/* Opportunity Analysis */}
          <Section title="Opportunity Analysis">
            <div className="space-y-4">
              <ScoreBar label="Opportunity Score" value={lead.opportunity_score} />
              <ScoreBar label="Accessibility Score" value={lead.accessibility_score} />
              <ScoreBar label="SEO Score" value={lead.seo_score} />
              <ScoreBar label="Security Score" value={lead.security_score} />
              <ScoreBar label="Social Activity" value={lead.social_activity_score} />
              <ScoreBar label="Review Quality" value={lead.review_quality_score} />
            </div>
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 grid grid-cols-2 gap-3">
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded p-3 text-center">
                <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                  {(lead.website_speed_score ?? 0) > 0 ? lead.website_speed_score : "—"}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Speed</p>
              </div>
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded p-3 text-center">
                <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                  {lead.website_exists ? `${lead.website_age_days ?? 0}d` : "—"}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Site Age</p>
              </div>
            </div>
          </Section>

          {/* Priority Scores */}
          <Section title="Priority Scores">
            <div className="space-y-4">
              <ScoreBar label="Growth Score" value={lead.growth_score} />
              <ScoreBar label="Buying Intent" value={lead.buying_intent_score} />
              <div className="pt-2">
                <ScoreBar label="Overall Priority" value={lead.overall_priority_score} />
              </div>
            </div>
            {lead.estimated_lost_revenue !== undefined && lead.estimated_lost_revenue > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <p className="text-xs text-gray-500 dark:text-gray-400">Est. Lost Revenue / Month</p>
                <p className="text-xl font-bold text-red-600 dark:text-red-400">
                  ${lead.estimated_lost_revenue.toLocaleString()}
                </p>
              </div>
            )}
          </Section>

          {/* Tags */}
          {lead.tags && lead.tags.length > 0 && (
            <Section title="Tags">
              <div className="flex flex-wrap gap-2">
                {lead.tags.map((tag) => (
                  <span key={tag} className="inline-flex items-center rounded-md bg-gray-100 dark:bg-gray-700 px-2 py-1 text-xs font-medium text-gray-600 dark:text-gray-300">
                    {tag}
                  </span>
                ))}
              </div>
            </Section>
          )}

          {/* Notes */}
          {lead.notes && (
            <Section title="Notes">
              <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">{lead.notes}</p>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
