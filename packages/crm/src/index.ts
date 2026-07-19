import type { SupabaseClient } from "@supabase/supabase-js";
import type { Lead, LeadFilters, PaginatedResult } from "@acquire/shared";

/**
 * Maps filter-friendly ordering keys to the actual column names in the
 * leads table.
 */
const ORDER_COLUMN_MAP: Record<string, string> = {
  score: "overall_priority_score",
  date: "created_at",
  name: "business_name",
};

/**
 * CRMService — lead storage and lifecycle management backed by Supabase.
 *
 * All queries are automatically scoped to a single organization by passing
 * `organization_id` into every row. RLS provides defense-in-depth when
 * queries run in a Supabase-authenticated context, but the service does not
 * rely on RLS alone — it explicitly filters every query.
 */
export class CRMService {
  private supabase: SupabaseClient;
  private organizationId: string;

  /**
   * @param supabaseClient  A Supabase JS client (v2). If null/undefined the
   *                        constructor will throw — callers should guard with
   *                        `getSupabaseClient()` and show a friendly message
   *                        when the database is not configured.
   * @param organizationId  The tenant uuid that owns all leads managed by
   *                        this service instance.
   */
  constructor(supabaseClient: SupabaseClient | null, organizationId: string) {
    if (!supabaseClient) {
      throw new Error(
        "CRMService: Supabase client is not available. " +
          "Ensure SUPABASE_URL and SUPABASE_ANON_KEY environment variables are set."
      );
    }
    if (!organizationId) {
      throw new Error("CRMService: organizationId is required.");
    }
    this.supabase = supabaseClient;
    this.organizationId = organizationId;
  }

  // ── createLead ──────────────────────────────────────────────────────

  /**
   * Insert a new lead. The `organization_id` is injected automatically so
   * callers cannot accidentally create leads under the wrong tenant.
   */
  async createLead(
    data: Omit<Lead, "id" | "organization_id" | "created_at" | "updated_at">
  ): Promise<Lead> {
    const { data: lead, error } = await this.supabase
      .from("leads")
      .insert({ ...data, organization_id: this.organizationId })
      .select()
      .single();

    if (error) {
      throw new Error(`CRMService.createLead failed: ${error.message}`);
    }
    return lead as Lead;
  }

  // ── getLead ─────────────────────────────────────────────────────────

  /**
   * Retrieve a single lead by ID, scoped to the current organization.
   */
  async getLead(id: string): Promise<Lead | null> {
    const { data, error } = await this.supabase
      .from("leads")
      .select()
      .eq("id", id)
      .eq("organization_id", this.organizationId)
      .maybeSingle();

    if (error) {
      throw new Error(`CRMService.getLead failed: ${error.message}`);
    }
    return data as Lead | null;
  }

  // ── listLeads ───────────────────────────────────────────────────────

  /**
   * List leads with optional filtering, text search, pagination, and
   * ordering. All results are scoped to the current organization.
   */
  async listLeads(filters: LeadFilters = {}): Promise<PaginatedResult<Lead>> {
    const {
      status,
      industry,
      city,
      state,
      search,
      min_score,
      max_score,
      limit = 50,
      offset = 0,
      order_by = "date",
      order_dir = "desc",
    } = filters;

    let query = this.supabase
      .from("leads")
      .select("*", { count: "exact" })
      .eq("organization_id", this.organizationId)
      .neq("status", "archived"); // skip archived by default

    // Exact-match filters
    if (status) query = query.eq("status", status);
    if (industry) query = query.eq("industry", industry);
    if (city) query = query.eq("city", city);
    if (state) query = query.eq("state", state);

    // Score range
    if (min_score !== undefined) {
      query = query.gte("overall_priority_score", min_score);
    }
    if (max_score !== undefined) {
      query = query.lte("overall_priority_score", max_score);
    }

    // Free-text search on business_name
    if (search) {
      query = query.ilike("business_name", `%${search}%`);
    }

    // Ordering
    const column = ORDER_COLUMN_MAP[order_by] ?? ORDER_COLUMN_MAP.date;
    query = query.order(column, { ascending: order_dir === "asc" });

    // Pagination
    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) {
      throw new Error(`CRMService.listLeads failed: ${error.message}`);
    }

    return {
      data: (data ?? []) as Lead[],
      total: count ?? 0,
      limit,
      offset,
    };
  }

  // ── updateLead ──────────────────────────────────────────────────────

  /**
   * Partial update of a lead. Only the provided fields are changed.
   * The update is scoped by organization_id.
   */
  async updateLead(id: string, data: Partial<Lead>): Promise<Lead> {
    // Strip fields that should never be overwritten by callers
    const { id: _id, organization_id: _oid, created_at: _cat, ...safe } = data as Record<string, unknown>;

    const { data: lead, error } = await this.supabase
      .from("leads")
      .update(safe)
      .eq("id", id)
      .eq("organization_id", this.organizationId)
      .select()
      .single();

    if (error) {
      throw new Error(`CRMService.updateLead failed: ${error.message}`);
    }
    return lead as Lead;
  }

  // ── deleteLead ──────────────────────────────────────────────────────

  /**
   * Soft-delete: sets status to 'archived'. The row remains in the database
   * for audit purposes but is excluded from default `listLeads` queries.
   */
  async deleteLead(id: string): Promise<void> {
    const { error } = await this.supabase
      .from("leads")
      .update({ status: "archived" })
      .eq("id", id)
      .eq("organization_id", this.organizationId);

    if (error) {
      throw new Error(`CRMService.deleteLead failed: ${error.message}`);
    }
  }
}
