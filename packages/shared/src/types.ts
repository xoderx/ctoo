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
  name: string;
  role: "owner" | "admin" | "member";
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

/** A discovered business lead, scoped to an organization. */
export interface Lead {
  id: string;
  organization_id: string;

  // Core identity
  business_name: string;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;

  // Discovery metadata
  source: LeadSource;
  source_id?: string; // external platform ID (Google Place ID, Yelp ID, etc.)
  source_url?: string; // URL of the source listing

  // Enrichment data (populated by LeadDiscoveryService)
  has_website: boolean;
  website_quality?: "none" | "poor" | "fair" | "good" | "excellent";
  google_rating?: number;
  yelp_rating?: number;
  review_count?: number;
  categories?: string[];

  // Pipeline
  status: LeadStatus;
  assigned_to?: string; // user id
  notes?: string;
  score?: number; // 0-100 lead quality score

  created_at: string;
  updated_at: string;
}

/** Filters for listing leads. */
export interface LeadFilters {
  organization_id: string;
  status?: LeadStatus;
  source?: LeadSource;
  city?: string;
  state?: string;
  assigned_to?: string;
  search?: string; // free-text search across name, email, etc.
  limit?: number;
  offset?: number;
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
