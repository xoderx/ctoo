// ── Core multi-tenant types for the Acquire platform ──

/** A tenant organization. Every record belongs to one organization. */
export interface Organization {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

/** A platform user, scoped to an organization. */
export interface User {
  id: string;
  organization_id: string;
  email: string;
  role: string;
  created_at: string;
  updated_at: string;
}

/** Discovery source enum — where the lead was found. */
export type LeadSource =
  | "google_maps"
  | "yelp"
  | "bbb"
  | "manual"
  | "api";

/** Lead status tracked through the pipeline. */
export type LeadStatus =
  | "discovered"
  | "enriched"
  | "website_previewed"
  | "contacted"
  | "engaged"
  | "closed_won"
  | "closed_lost"
  | "archived";

/** Full lead schema — Phase 1 discovery + Phase 2 opportunity analysis. */
export interface Lead {
  id: string;
  organization_id: string;

  // ── Phase 1: Core identity ──
  business_name: string;
  industry?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  website?: string;
  google_business_url?: string;
  yelp_url?: string;
  facebook_url?: string;
  bbb_url?: string;
  owner_name?: string;
  social_profiles?: Record<string, string>;
  hours?: Record<string, unknown>;
  reviews_rating?: number;
  reviews_count?: number;
  photos?: string[];
  business_description?: string;
  estimated_company_size?: string;
  estimated_revenue?: string;
  years_in_business?: number;

  // ── Phase 2: Opportunity analysis ──
  website_exists?: boolean;
  website_age_days?: number;
  website_speed_score?: number;
  accessibility_score?: number;
  seo_score?: number;
  security_score?: number;
  mobile_responsive?: boolean;
  broken_links_count?: number;
  has_schema_markup?: boolean;
  has_analytics?: boolean;
  google_business_optimized?: boolean;
  social_activity_score?: number;
  review_quality_score?: number;

  // ── Computed scores ──
  opportunity_score?: number;
  estimated_lost_revenue?: number;
  growth_score?: number;
  buying_intent_score?: number;
  overall_priority_score?: number;

  // ── Pipeline ──
  status: LeadStatus;
  source?: string;
  notes?: string;
  tags?: string[];

  created_at: string;
  updated_at: string;
}

/** Filters for listing leads. */
export interface LeadFilters {
  status?: LeadStatus;
  industry?: string;
  city?: string;
  state?: string;
  search?: string;
  min_score?: number;
  max_score?: number;
  limit?: number;
  offset?: number;
  order_by?: "score" | "date" | "name";
  order_dir?: "asc" | "desc";
}

/** Paginated result wrapper. */
export interface PaginatedResult<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

/** Result from a lead discovery search. */
export interface DiscoveryResult {
  leads: Lead[];
  source: LeadSource;
  query: string;
  location: string;
  total_found: number;
}

/** Complete analysis output for a lead — Phase 2 opportunity analysis engine. */
export interface LeadAnalysis {
  website_speed_score: number;
  accessibility_score: number;
  seo_score: number;
  security_score: number;
  mobile_responsive: boolean;
  broken_links_count: number;
  has_schema_markup: boolean;
  has_analytics: boolean;
  google_business_optimized: boolean;
  social_activity_score: number;
  review_quality_score: number;
  opportunity_score: number;
  estimated_lost_revenue: number;
  growth_score: number;
  buying_intent_score: number;
  overall_priority_score: number;
}
